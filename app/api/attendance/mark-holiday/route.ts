import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { dateForDay, daysInMonth } from "@/lib/attendance";

// POST: tandai SATU tanggal sebagai Libur untuk SEMUA teknisi aktif sekaligus.
// Dipakai untuk hari libur nasional (mis. 25 Desember) supaya tidak perlu diisi satu-satu per teknisi.
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["KORDINATOR", "ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { month, day } = body;

  if (!month || !day) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }
  const dayNum = Number(day);
  if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > daysInMonth(month)) {
    return NextResponse.json({ error: "Tanggal tidak valid" }, { status: 400 });
  }

  const date = dateForDay(month, dayNum);

  const technicians = await prisma.user.findMany({
    where: { role: "HPS", active: true },
    select: { id: true },
  });

  await prisma.$transaction(
    technicians.map((t) =>
      prisma.attendance.upsert({
        where: { userId_date: { userId: t.id, date } },
        update: { status: "LIBUR" },
        create: { userId: t.id, date, status: "LIBUR" },
      })
    )
  );

  return NextResponse.json({ ok: true, count: technicians.length });
}
