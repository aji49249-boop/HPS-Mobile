import { prisma } from "@/lib/prisma";
import {
  AttendanceStatusCode,
  AttendanceSummary,
  daysInMonth,
  dateForDay,
  summarizeAttendance,
} from "@/lib/attendance";

export type AttendancePageData = {
  technicians: { id: string; name: string; hpsNumber: number | null; plate: string | null }[];
  records: Record<string, Record<number, AttendanceStatusCode>>;
  summaries: Record<string, AttendanceSummary>;
  unitsCompleted: Record<string, number>; // userId -> jumlah Work Order berstatus DONE bulan ini
};

// Server-only: ambil data teknisi aktif + rekaman absensi satu bulan, siap dipakai AttendanceCalendar.
export async function getAttendancePageData(monthKey: string): Promise<AttendancePageData> {
  const monthStart = dateForDay(monthKey, 1);
  const monthEnd = dateForDay(monthKey, daysInMonth(monthKey));
  const nextMonthStart = new Date(monthEnd.getTime() + 24 * 60 * 60 * 1000);

  const [technicians, rows, doneTasks] = await Promise.all([
    prisma.user.findMany({
      where: { role: "HPS", active: true },
      orderBy: { hpsNumber: "asc" },
      select: { id: true, name: true, hpsNumber: true, plate: true },
    }),
    prisma.attendance.findMany({
      where: { date: { gte: monthStart, lte: monthEnd } },
      select: { userId: true, date: true, status: true },
    }),
    prisma.task.findMany({
      where: { status: "DONE", scheduledDate: { gte: monthStart, lt: nextMonthStart } },
      select: { assignedToId: true },
    }),
  ]);

  const records: AttendancePageData["records"] = {};
  for (const row of rows) {
    const day = row.date.getUTCDate();
    records[row.userId] = records[row.userId] || {};
    records[row.userId][day] = row.status as AttendanceStatusCode;
  }

  const summaries: AttendancePageData["summaries"] = {};
  for (const t of technicians) {
    summaries[t.id] = summarizeAttendance(monthKey, records[t.id] || {});
  }

  const unitsCompleted: Record<string, number> = {};
  for (const task of doneTasks) {
    unitsCompleted[task.assignedToId] = (unitsCompleted[task.assignedToId] || 0) + 1;
  }

  return { technicians, records, summaries, unitsCompleted };
}
