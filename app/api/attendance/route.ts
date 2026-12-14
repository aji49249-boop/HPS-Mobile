import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { dateForDay } from "@/lib/attendance";

const VALID_STATUS = ["HADIR", "IZIN", "SAKIT", "ALPHA", "LIBUR", "CUTI"];

// POST: set (atau hapus, kalau status null) status absensi satu teknisi pada satu tanggal.
// Dipakai saat Kordinator/Admin klik kotak tanggal di Kalender Kehadiran.
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["KORDINATOR", "ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { userId, month, day, status } = body;

  if (!userId || !month || !day) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }
  if (status !== null && !VALID_STATUS.includes(status)) {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }

  const date = dateForDay(month, Number(day));

  if (status === null) {
    await prisma.attendance.deleteMany({ where: { userId, date } });
    return NextResponse.json({ ok: true, status: null });
  }

  const record = await prisma.attendance.upsert({
    where: { userId_date: { userId, date } },
    update: { status },
    create: { userId, date, status },
  });

  return NextResponse.json({ ok: true, status: record.status });
}
