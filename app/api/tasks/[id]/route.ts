import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, requireRole } from "@/lib/apiAuth";

// PATCH: update status tugas.
// HPS boleh ubah status tugas miliknya sendiri jadi IN_PROGRESS atau CANCELLED
// (CANCELLED hanya kalau tugas belum selesai/sudah dibatalkan).
// Kordinator/Admin boleh ubah apa saja termasuk reassign/cancel.
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireUser();
  if (error) return error;

  const task = await prisma.task.findUnique({ where: { id: params.id } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

  const body = await req.json();

  if (user.role === "HPS") {
    if (task.assignedToId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    // HPS hanya boleh set status IN_PROGRESS atau CANCELLED pada tugasnya sendiri
    if (body.status !== "IN_PROGRESS" && body.status !== "CANCELLED") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (body.status === "CANCELLED" && (task.status === "DONE" || task.status === "CANCELLED")) {
      return NextResponse.json({ error: "Tugas ini sudah tidak bisa dibatalkan" }, { status: 400 });
    }
    const updated = await prisma.task.update({
      where: { id: params.id },
      data: { status: body.status },
    });
    return NextResponse.json(updated);
  }

  if (user.role === "KORDINATOR" || user.role === "ADMIN") {
    const data: any = {};
    if (body.status) data.status = body.status;
    if (body.assignedToId) data.assignedToId = body.assignedToId;
    if (body.scheduledDate) data.scheduledDate = new Date(body.scheduledDate);
    if (body.title) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.locationUrl !== undefined) data.locationUrl = body.locationUrl || null;

    const updated = await prisma.task.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json(updated);
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["KORDINATOR", "ADMIN"]);
  if (error) return error;

  await prisma.task.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
