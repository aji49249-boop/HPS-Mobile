import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { classifyKelas } from "@/lib/kelas";

export async function GET() {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const vehicles = await prisma.vehicle.findMany({
    include: { customer: true, tasks: { include: { report: true }, orderBy: { scheduledDate: "desc" } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(vehicles);
}

export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { customerId, plateNumber, model, year, color, kelas } = body;
  if (!customerId || !plateNumber || !model) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }

  // Kelas dipakai utk hitung harga Flat Rate otomatis. Kalau tidak dikirim manual,
  // coba tebak dari nama model; kalau tidak terdeteksi, dibiarkan kosong (diisi manual nanti).
  const kelasFinal = kelas || classifyKelas(model);

  try {
    const vehicle = await prisma.vehicle.create({
      data: {
        customerId,
        plateNumber,
        model,
        year: year ? Number(year) : null,
        color,
        kelas: kelasFinal || null,
      },
    });
    return NextResponse.json(vehicle, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Nomor polisi sudah terdaftar" }, { status: 400 });
    }
    throw e;
  }
}
