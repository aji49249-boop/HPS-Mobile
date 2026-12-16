import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/apiAuth";
import { hitungHargaJasaKatalog } from "@/lib/kelas";

const PPN_RATE = 0.11;

async function recomputeTotal(tx: any, taskId: string) {
  const task = await tx.task.findUnique({
    where: { id: taskId },
    include: { jasaItems: true, spareparts: true },
  });
  if (!task) return;
  const subtotalJasa = task.jasaItems.reduce((s: number, i: any) => s + i.priceSnap * i.qty, 0);
  const subtotalPart = task.spareparts.reduce((s: number, i: any) => s + i.priceSnap * i.qty, 0);
  const afterDiscount = Math.max(0, subtotalJasa + subtotalPart - task.discount);
  const ppnAmount = task.ppnEnabled ? Math.round(afterDiscount * PPN_RATE) : 0;
  const grandTotal = afterDiscount + ppnAmount;
  await tx.task.update({
    where: { id: taskId },
    data: { subtotalJasa, subtotalPart, ppnAmount, grandTotal },
  });
}

// Boleh ubah/tambah item jika tugas belum DONE. Admin/Kordinator selalu boleh;
// HPS hanya boleh pada tugasnya sendiri dan selama belum DONE/CANCELLED.
async function canModify(task: any, user: any) {
  if (user.role === "ADMIN" || user.role === "KORDINATOR") return true;
  if (user.role === "HPS") {
    return task.assignedToId === user.id && task.status !== "DONE" && task.status !== "CANCELLED";
  }
  return false;
}

// POST: tambah jasa/sparepart tambahan ke tugas (mis. ada pekerjaan tambahan di lapangan).
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireUser();
  if (error) return error;

  const task = await prisma.task.findUnique({ where: { id: params.id }, include: { vehicle: true } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
  if (!(await canModify(task, user))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { type, id, qty } = body; // type: 'jasa' | 'jasaKatalog' | 'sparepart'
  const quantity = Math.max(1, Number(qty) || 1);
  if (type !== "jasa" && type !== "jasaKatalog" && type !== "sparepart") {
    return NextResponse.json({ error: "Tipe item tidak valid" }, { status: 400 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (type === "jasa") {
        const jasa = await tx.jasa.findUnique({ where: { id } });
        if (!jasa) throw new Error("Jasa tidak ditemukan");
        await tx.taskJasa.create({
          data: { taskId: task.id, jasaId: jasa.id, qty: quantity, priceSnap: jasa.price },
        });
      } else if (type === "jasaKatalog") {
        const item = await tx.jasaKatalog.findUnique({ where: { id } });
        if (!item) throw new Error("Jasa katalog tidak ditemukan");
        if (item.hargaLangsung == null && !task.vehicle?.kelas) {
          throw new Error("Kendaraan pada Work Order ini belum punya Kelas — isi dulu Kelas kendaraannya di menu Pelanggan.");
        }
        const harga = hitungHargaJasaKatalog(item, task.vehicle?.kelas ?? null);
        await tx.taskJasa.create({
          data: {
            taskId: task.id,
            jasaKatalogId: item.id,
            namaSnap: item.nama,
            qty: quantity,
            priceSnap: harga,
          },
        });
      } else {
        const part = await tx.sparepart.findUnique({ where: { id } });
        if (!part) throw new Error("Sparepart tidak ditemukan");
        await tx.taskSparepart.create({
          data: { taskId: task.id, sparepartId: part.id, qty: quantity, priceSnap: part.price },
        });
        await tx.sparepartStock.upsert({
          where: { sparepartId_userId: { sparepartId: part.id, userId: task.assignedToId } },
          update: { qty: { decrement: quantity } },
          create: { sparepartId: part.id, userId: task.assignedToId, qty: -quantity },
        });
      }
      await recomputeTotal(tx, task.id);
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal menambah item" }, { status: 400 });
  }

  const updated = await prisma.task.findUnique({
    where: { id: task.id },
    include: { jasaItems: { include: { jasa: true, jasaKatalog: true } }, spareparts: { include: { sparepart: true } } },
  });
  return NextResponse.json(updated, { status: 201 });
}

// DELETE: hapus item jasa/sparepart dari tugas. Jika sparepart, stok dikembalikan
// ke teknisi pemilik tugas (bukan gudang bersama).
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error } = await requireUser();
  if (error) return error;

  const task = await prisma.task.findUnique({ where: { id: params.id } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
  if (!(await canModify(task, user))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type"); // 'jasa' | 'jasaKatalog' | 'sparepart'
  const itemId = searchParams.get("itemId");
  if (!itemId || (type !== "jasa" && type !== "jasaKatalog" && type !== "sparepart")) {
    return NextResponse.json({ error: "Parameter tidak valid" }, { status: 400 });
  }

  let stockNote = "";
  try {
    await prisma.$transaction(async (tx) => {
      if (type === "jasa" || type === "jasaKatalog") {
        const item = await tx.taskJasa.findUnique({ where: { id: itemId } });
        if (!item || item.taskId !== task.id) throw new Error("Item tidak ditemukan");
        await tx.taskJasa.delete({ where: { id: itemId } });
      } else {
        const item = await tx.taskSparepart.findUnique({ where: { id: itemId }, include: { sparepart: true } });
        if (!item || item.taskId !== task.id) throw new Error("Item tidak ditemukan");
        await tx.taskSparepart.delete({ where: { id: itemId } });
        const restored = await tx.sparepartStock.upsert({
          where: { sparepartId_userId: { sparepartId: item.sparepartId, userId: task.assignedToId } },
          update: { qty: { increment: item.qty } },
          create: { sparepartId: item.sparepartId, userId: task.assignedToId, qty: item.qty },
        });
        stockNote = `${item.sparepart.name} dihapus — stok dikembalikan (jadi ${restored.qty}).`;
      }
      await recomputeTotal(tx, task.id);
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Gagal menghapus item" }, { status: 400 });
  }

  return NextResponse.json({ ok: true, note: stockNote });
}
