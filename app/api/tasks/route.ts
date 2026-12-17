import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, requireRole } from "@/lib/apiAuth";
import { hitungHargaJasaKatalog } from "@/lib/kelas";

const PPN_RATE = 0.11;

// GET: list tasks/work order. HPS hanya lihat miliknya, Kordinator/Admin lihat semua.
export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;

  const where = user.role === "HPS" ? { assignedToId: user.id } : {};

  const tasks = await prisma.task.findMany({
    where,
    include: {
      customer: true,
      vehicle: true,
      report: true,
      // password sengaja tidak di-select agar tidak pernah terkirim lewat API
      assignedTo: { select: { id: true, name: true, hpsNumber: true, plate: true } },
      jasaItems: { include: { jasa: true, jasaKatalog: true } },
      spareparts: { include: { sparepart: true } },
    },
    orderBy: { scheduledDate: "desc" },
  });
  return NextResponse.json(tasks);
}

// POST: buat Work Order baru (hanya Kordinator/Admin).
// Menerima katalog jasa & sparepart yang dipilih (keranjang), diskon, dan toggle PPN.
// Semua perhitungan total dihitung ulang di server agar tidak bisa dimanipulasi dari client.
export async function POST(req: NextRequest) {
  const { user, error } = await requireRole(["KORDINATOR", "ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const {
    title,
    scheduledDate,
    assignedToId,
    customerId,
    vehicleId,
    km,
    complaint,
    diagnosis,
    locationUrl,
    discount,
    ppnEnabled,
    jasaItems, // [{ jasaId, qty }]
    jasaKatalogItems, // [{ jasaKatalogId, qty }]
    sparepartItems, // [{ sparepartId, qty }]
  } = body;

  if (!scheduledDate || !assignedToId) {
    return NextResponse.json({ error: "Teknisi dan jadwal wajib diisi" }, { status: 400 });
  }

  const jasaList: { jasaId: string; qty: number }[] = Array.isArray(jasaItems) ? jasaItems : [];
  const katalogList: { jasaKatalogId: string; qty: number }[] = Array.isArray(jasaKatalogItems)
    ? jasaKatalogItems
    : [];
  const partList: { sparepartId: string; qty: number }[] = Array.isArray(sparepartItems)
    ? sparepartItems
    : [];

  if (jasaList.length === 0 && katalogList.length === 0 && partList.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu jasa atau sparepart" },
      { status: 400 }
    );
  }

  const [jasaMaster, katalogMaster, partMaster, vehicle] = await Promise.all([
    prisma.jasa.findMany({ where: { id: { in: jasaList.map((j) => j.jasaId) } } }),
    prisma.jasaKatalog.findMany({ where: { id: { in: katalogList.map((j) => j.jasaKatalogId) } } }),
    prisma.sparepart.findMany({ where: { id: { in: partList.map((p) => p.sparepartId) } } }),
    vehicleId ? prisma.vehicle.findUnique({ where: { id: vehicleId } }) : Promise.resolve(null),
  ]);

  const butuhKelasDulu = katalogMaster.some((k) => k.hargaLangsung == null);
  if (butuhKelasDulu && !vehicle?.kelas) {
    return NextResponse.json(
      { error: "Kendaraan belum punya Kelas — isi dulu Kelas kendaraannya di menu Pelanggan sebelum pakai Jasa Flat Rate." },
      { status: 400 }
    );
  }

  const katalogHarga = new Map<string, number>();
  for (const k of katalogMaster) {
    katalogHarga.set(k.id, hitungHargaJasaKatalog(k, vehicle?.kelas ?? null));
  }

  const subtotalJasa =
    jasaList.reduce((sum, item) => {
      const jasa = jasaMaster.find((j) => j.id === item.jasaId);
      return sum + (jasa ? jasa.price * item.qty : 0);
    }, 0) +
    katalogList.reduce((sum, item) => {
      const harga = katalogHarga.get(item.jasaKatalogId) ?? 0;
      return sum + harga * item.qty;
    }, 0);

  const subtotalPart = partList.reduce((sum, item) => {
    const part = partMaster.find((p) => p.id === item.sparepartId);
    return sum + (part ? part.price * item.qty : 0);
  }, 0);

  const discountValue = Math.max(0, Number(discount) || 0);
  const afterDiscount = Math.max(0, subtotalJasa + subtotalPart - discountValue);
  const ppnAmount = ppnEnabled ? Math.round(afterDiscount * PPN_RATE) : 0;
  const grandTotal = afterDiscount + ppnAmount;

  const autoTitle =
    title ||
    jasaMaster.map((j) => j.name).join(", ") ||
    katalogMaster.map((j) => j.nama).join(", ") ||
    partMaster.map((p) => p.name).join(", ") ||
    "Work Order";

  // Stok sparepart dipisah per teknisi: saat Work Order dibuat, stok yang berkurang
  // hanya milik teknisi yang menerima tugas ini (assignedToId) — bukan gudang bersama.
  const task = await prisma.$transaction(async (tx) => {
    const created = await tx.task.create({
      data: {
        title: autoTitle,
        scheduledDate: new Date(scheduledDate),
        assignedToId,
        customerId: customerId || null,
        vehicleId: vehicleId || null,
        createdById: user.id,
        km: km ? Number(km) : null,
        complaint: complaint || null,
        diagnosis: diagnosis || null,
        locationUrl: locationUrl || null,
        discount: discountValue,
        ppnEnabled: !!ppnEnabled,
        ppnAmount,
        subtotalJasa,
        subtotalPart,
        grandTotal,
        jasaItems: {
          create: [
            ...jasaList
              .filter((item) => jasaMaster.some((j) => j.id === item.jasaId))
              .map((item) => ({
                jasaId: item.jasaId,
                qty: item.qty,
                priceSnap: jasaMaster.find((j) => j.id === item.jasaId)!.price,
              })),
            ...katalogList
              .filter((item) => katalogMaster.some((j) => j.id === item.jasaKatalogId))
              .map((item) => ({
                jasaKatalogId: item.jasaKatalogId,
                namaSnap: katalogMaster.find((j) => j.id === item.jasaKatalogId)!.nama,
                qty: item.qty,
                priceSnap: katalogHarga.get(item.jasaKatalogId) ?? 0,
              })),
          ],
        },
        spareparts: {
          create: partList
            .filter((item) => partMaster.some((p) => p.id === item.sparepartId))
            .map((item) => ({
              sparepartId: item.sparepartId,
              qty: item.qty,
              priceSnap: partMaster.find((p) => p.id === item.sparepartId)!.price,
            })),
        },
      },
    });

    for (const item of partList) {
      if (!partMaster.some((p) => p.id === item.sparepartId)) continue;
      await tx.sparepartStock.upsert({
        where: { sparepartId_userId: { sparepartId: item.sparepartId, userId: assignedToId } },
        update: { qty: { decrement: item.qty } },
        create: { sparepartId: item.sparepartId, userId: assignedToId, qty: -item.qty },
      });
    }

    return created;
  });

  return NextResponse.json(task, { status: 201 });
}
