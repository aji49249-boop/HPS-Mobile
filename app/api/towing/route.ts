import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { jakartaDayRange, TOWING_DAILY_QUOTA } from "@/lib/towing";

// GET: daftar semua aktivitas towing (Kordinator & Admin).
export async function GET() {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const activities = await prisma.towingActivity.findMany({
    include: {
      createdBy: { select: { id: true, name: true } },
    },
    orderBy: { startTime: "desc" },
  });
  return NextResponse.json(activities);
}

// POST: catat aktivitas towing baru (Kordinator & Admin).
// Salesman bukan anggota tim HPS yang ada di sistem (tidak ada target/stok/performa
// untuk dia), jadi namanya diketik bebas, bukan dipilih dari daftar User.
export async function POST(req: NextRequest) {
  const { user, error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const body = await req.json();
  const {
    customerName,
    vehicleInfo,
    fromLocation,
    toLocation,
    startTime,
    endTime,
    salesmanName,
    cost,
    notes,
  } = body;

  if (!customerName || !vehicleInfo || !fromLocation || !toLocation || !startTime) {
    return NextResponse.json(
      { error: "Nama pelanggan, kendaraan, lokasi asal/tujuan, dan jam mulai wajib diisi." },
      { status: 400 }
    );
  }

  // Jatah towing dibatasi 1 per hari.
  const { start, end } = jakartaDayRange(new Date(startTime));
  const sudahAda = await prisma.towingActivity.count({ where: { startTime: { gte: start, lt: end } } });
  if (sudahAda >= TOWING_DAILY_QUOTA) {
    return NextResponse.json(
      { error: `Jatah towing untuk tanggal ini sudah terpakai (maksimal ${TOWING_DAILY_QUOTA} towing per hari).` },
      { status: 400 }
    );
  }

  const activity = await prisma.towingActivity.create({
    data: {
      customerName,
      vehicleInfo,
      fromLocation,
      toLocation,
      startTime: new Date(startTime),
      endTime: endTime ? new Date(endTime) : null,
      salesmanName: salesmanName || null,
      cost: cost ? Number(cost) : null,
      notes: notes || null,
      createdById: user.id,
    },
    include: {
      createdBy: { select: { id: true, name: true } },
    },
  });
  return NextResponse.json(activity, { status: 201 });
}
