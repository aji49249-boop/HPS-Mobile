import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, requireRole } from "@/lib/apiAuth";

// GET: list laporan. HPS lihat miliknya, Kordinator/Admin lihat semua.
export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;

  const where = user.role === "HPS" ? { submittedById: user.id } : {};

  const reports = await prisma.report.findMany({
    where,
    include: {
      task: { include: { customer: true, vehicle: true } },
      // password sengaja tidak di-select agar tidak pernah terkirim lewat API
      submittedBy: { select: { id: true, name: true, hpsNumber: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(reports);
}

// POST: HPS submit laporan untuk tugas miliknya.
export async function POST(req: NextRequest) {
  const { user, error } = await requireRole(["HPS", "ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { taskId, notes, photos } = body;

  if (!taskId) {
    return NextResponse.json({ error: "taskId wajib diisi" }, { status: 400 });
  }

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

  if (user.role === "HPS" && task.assignedToId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const existing = await prisma.report.findUnique({ where: { taskId } });
  if (existing) {
    return NextResponse.json({ error: "Laporan untuk tugas ini sudah ada" }, { status: 400 });
  }

  const report = await prisma.report.create({
    data: {
      taskId,
      submittedById: user.id,
      notes: notes || null,
      photos: Array.isArray(photos) ? photos : [],
    },
  });

  await prisma.task.update({
    where: { id: taskId },
    data: { status: "DONE" },
  });

  return NextResponse.json(report, { status: 201 });
}
