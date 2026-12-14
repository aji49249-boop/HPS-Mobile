import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { dateForDay, monthKeyNow } from "@/lib/attendance";

// POST: tandai semua teknisi HPS aktif sebagai "Hadir" untuk hari ini (bulan berjalan).
export async function POST() {
  const { error } = await requireRole(["KORDINATOR", "ADMIN"]);
  if (error) return error;

  const month = monthKeyNow();
  const today = new Date().getDate();
  const date = dateForDay(month, today);

  const technicians = await prisma.user.findMany({
    where: { role: "HPS", active: true },
    select: { id: true },
  });

  await prisma.$transaction(
    technicians.map((t) =>
      prisma.attendance.upsert({
        where: { userId_date: { userId: t.id, date } },
        update: { status: "HADIR" },
        create: { userId: t.id, date, status: "HADIR" },
      })
    )
  );

  return NextResponse.json({ ok: true, count: technicians.length });
}
