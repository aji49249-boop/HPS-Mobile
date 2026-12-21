import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

// GET: daftar semua aktivitas towing (Kordinator & Admin).
export async function GET() {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const activities = await prisma.towingActivity.findMany({
    include: {
      technician: { select: { id: true, name: true, hpsNumber: true } },
      createdBy: { select: { id: true, name: true } },
    },
    orderBy: { startTime: "desc" },
  });
  return NextResponse.json(activities);
}

// POST: catat aktivitas towing baru (Kordinator & Admin).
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
    technicianId,
    cost,
    notes,
  } = body;

  if (!customerName || !vehicleInfo || !fromLocation || !toLocation || !startTime) {
    return NextResponse.json(
      { error: "Nama pelanggan, kendaraan, lokasi asal/tujuan, dan jam mulai wajib diisi." },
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
      technicianId: technicianId || null,
      cost: cost ? Number(cost) : null,
      notes: notes || null,
      createdById: user.id,
    },
    include: {
      technician: { select: { id: true, name: true, hpsNumber: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
  return NextResponse.json(activity, { status: 201 });
}
