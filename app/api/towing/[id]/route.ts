import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { jakartaDayRange, TOWING_DAILY_QUOTA } from "@/lib/towing";

// PATCH: ubah data aktivitas towing (mis. isi jam selesai, koreksi data).
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (body.customerName !== undefined) data.customerName = body.customerName;
  if (body.vehicleInfo !== undefined) data.vehicleInfo = body.vehicleInfo;
  if (body.fromLocation !== undefined) data.fromLocation = body.fromLocation;
  if (body.toLocation !== undefined) data.toLocation = body.toLocation;
  if (body.startTime !== undefined) data.startTime = new Date(body.startTime);
  if (body.endTime !== undefined) data.endTime = body.endTime ? new Date(body.endTime) : null;
  if (body.salesmanName !== undefined) data.salesmanName = body.salesmanName || null;
  if (body.cost !== undefined) data.cost = body.cost ? Number(body.cost) : null;
  if (body.notes !== undefined) data.notes = body.notes || null;

  // Kalau jam mulai dipindah ke tanggal lain, pastikan jatah 1/hari tanggal itu belum terpakai
  // oleh catatan towing LAIN (bukan catatan ini sendiri).
  if (data.startTime instanceof Date) {
    const { start, end } = jakartaDayRange(data.startTime);
    const sudahAda = await prisma.towingActivity.count({
      where: { startTime: { gte: start, lt: end }, NOT: { id: params.id } },
    });
    if (sudahAda >= TOWING_DAILY_QUOTA) {
      return NextResponse.json(
        { error: `Jatah towing untuk tanggal itu sudah terpakai (maksimal ${TOWING_DAILY_QUOTA} towing per hari).` },
        { status: 400 }
      );
    }
  }

  const activity = await prisma.towingActivity.update({
    where: { id: params.id },
    data,
    include: {
      createdBy: { select: { id: true, name: true } },
    },
  });
  return NextResponse.json(activity);
}

// DELETE: hapus catatan towing (mis. salah input).
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  await prisma.towingActivity.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
