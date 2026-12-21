import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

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
  if (body.technicianId !== undefined) data.technicianId = body.technicianId || null;
  if (body.cost !== undefined) data.cost = body.cost ? Number(body.cost) : null;
  if (body.notes !== undefined) data.notes = body.notes || null;

  const activity = await prisma.towingActivity.update({
    where: { id: params.id },
    data,
    include: {
      technician: { select: { id: true, name: true, hpsNumber: true } },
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
