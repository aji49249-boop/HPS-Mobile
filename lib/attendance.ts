// Helper bersama untuk fitur Absensi Petugas — dipakai server component (fetch & kalkulasi)
// maupun client component (label, warna, urutan klik status).

export type AttendanceStatusCode = "HADIR" | "IZIN" | "SAKIT" | "ALPHA" | "LIBUR" | "CUTI";

// Target unit pekerjaan yang diharapkan selesai per teknisi per hari dia benar-benar Hadir.
export const UNIT_TARGET_PER_DAY = 3.5;

// Target Unit = UNIT_TARGET_PER_DAY x jumlah hari Hadir (hariH) saja — hari Izin/Sakit/Alpha/Libur/Cuti
// atau hari besar tidak dihitung targetnya; piket hari Minggu yang ditandai Hadir ikut terhitung.
export function unitTargetFromHadir(hadirDays: number): number {
  return Math.round(hadirDays * UNIT_TARGET_PER_DAY * 10) / 10;
}

export const ATTENDANCE_STATUS: Record<
  AttendanceStatusCode,
  { label: string; short: string; color: string }
> = {
  HADIR: { label: "Hadir", short: "H", color: "var(--c-green)" },
  IZIN: { label: "Izin", short: "I", color: "var(--c-purple)" },
  SAKIT: { label: "Sakit", short: "S", color: "var(--c-blue)" },
  ALPHA: { label: "Alpha / Tanpa Keterangan", short: "A", color: "var(--danger)" },
  LIBUR: { label: "Libur", short: "L", color: "var(--text-faint)" },
  CUTI: { label: "Cuti", short: "C", color: "var(--c-cyan)" },
};

// Urutan saat kotak tanggal diklik berkali-kali: Hadir -> Izin -> Sakit -> Alpha -> Libur -> Cuti -> kosong -> Hadir ...
export const ATTENDANCE_CYCLE: (AttendanceStatusCode | null)[] = [
  "HADIR",
  "IZIN",
  "SAKIT",
  "ALPHA",
  "LIBUR",
  "CUTI",
  null,
];

export function nextAttendanceStatus(current: AttendanceStatusCode | null): AttendanceStatusCode | null {
  const idx = ATTENDANCE_CYCLE.indexOf(current);
  return ATTENDANCE_CYCLE[(idx + 1) % ATTENDANCE_CYCLE.length];
}

export function monthKeyNow(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [year, month] = monthKey.split("-").map(Number);
  return { year, month };
}

export function monthLabel(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

export function daysInMonth(monthKey: string): number {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(year, month, 0).getDate();
}

// Minggu dianggap hari libur bawaan; Target Hari Kerja = jumlah hari sebulan dikurangi hari Minggu.
export function targetWorkDays(monthKey: string): number {
  const { year, month } = parseMonthKey(monthKey);
  const n = daysInMonth(monthKey);
  let count = 0;
  for (let d = 1; d <= n; d++) {
    if (new Date(year, month - 1, d).getDay() !== 0) count++;
  }
  return count;
}

export function isSunday(monthKey: string, day: number): boolean {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(year, month - 1, day).getDay() === 0;
}

// Target Hari Kerja TIM (dipakai di kartu ringkasan atas): sama seperti targetWorkDays, tapi hari
// yang ditandai Libur untuk SEMUA teknisi aktif (mis. libur nasional seperti 25 Desember) ikut
// dikurangi juga — jadi tidak hanya hari Minggu.
export function teamTargetWorkDays(
  monthKey: string,
  technicianIds: string[],
  records: Record<string, Record<number, AttendanceStatusCode>>
): number {
  const base = targetWorkDays(monthKey);
  if (technicianIds.length === 0) return base;
  const n = daysInMonth(monthKey);
  let holidayDays = 0;
  for (let d = 1; d <= n; d++) {
    if (isSunday(monthKey, d)) continue; // sudah terhitung di base
    const allLibur = technicianIds.every((id) => records[id]?.[d] === "LIBUR");
    if (allLibur) holidayDays++;
  }
  return Math.max(0, base - holidayDays);
}

// Tanggal (hari ke-`day` pada `monthKey`) sebagai Date UTC tengah malam — dipakai sebagai kunci
// unik di database (kolom `date` di model Attendance).
export function dateForDay(monthKey: string, day: number): Date {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(Date.UTC(year, month - 1, day));
}

export function dayFromDate(date: Date): number {
  return date.getUTCDate();
}

export type AttendanceSummary = {
  H: number;
  I: number;
  S: number;
  A: number;
  L: number;
  C: number;
  target: number;
  pct: number;
};

export function summarizeAttendance(
  monthKey: string,
  recordsByDay: Record<number, AttendanceStatusCode>
): AttendanceSummary {
  const n = daysInMonth(monthKey);
  let H = 0,
    I = 0,
    S = 0,
    A = 0,
    L = 0,
    C = 0;
  for (let d = 1; d <= n; d++) {
    const s = recordsByDay[d];
    if (s === "HADIR") H++;
    else if (s === "IZIN") I++;
    else if (s === "SAKIT") S++;
    else if (s === "ALPHA") A++;
    else if (s === "LIBUR") L++;
    else if (s === "CUTI") C++;
  }
  // Hari Libur & Cuti yang ditandai manual tidak dihitung sebagai kewajiban hari kerja teknisi ybs.
  const target = Math.max(0, targetWorkDays(monthKey) - L - C);
  const pct = target ? Math.round((H / target) * 100) : 0;
  return { H, I, S, A, L, C, target, pct };
}

// Daftar bulan untuk dropdown pemilih bulan: bulan berjalan + 3 bulan sebelumnya.
export function recentMonthOptions(count = 4): string[] {
  const now = new Date();
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}
