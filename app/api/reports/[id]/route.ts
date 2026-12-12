import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

// PATCH: Kordinator/Admin approve atau reject laporan
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireRole(["KORDINATOR", "ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { status, reviewNotes } = body;

  if (!["APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }

  if (status === "REJECTED") {
    // Kembalikan tugas ke status IN_PROGRESS agar HPS bisa revisi & kirim ulang laporan
    const existing = await prisma.report.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });

    await prisma.task.update({
      where: { id: existing.taskId },
      data: { status: "IN_PROGRESS" },
    });
    await prisma.report.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true, status: "REJECTED" });
  }

  const report = await prisma.report.update({
    where: { id: params.id },
    data: {
      status,
      reviewNotes: reviewNotes || null,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });

  return NextResponse.json(report);
}
