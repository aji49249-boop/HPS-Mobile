// Data untuk diagram batang "Jumlah Pekerjaan per Petugas — 7 Hari Terakhir"
// di halaman Laporan & Approval. Dihitung dari jadwal Work Order (Task.scheduledDate),
// dikelompokkan per hari kalender Jakarta supaya benar untuk teknisi di Indonesia.

const TZ = "Asia/Jakarta";

function dayKeyJakarta(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: TZ }); // yyyy-mm-dd
}

function shortDayLabelJakarta(d: Date): string {
  return d.toLocaleDateString("id-ID", { timeZone: TZ, weekday: "short" }).replace(/\.$/, "");
}

export type JobsChartDay = { key: string; label: string };

export function last7DaysJakarta(): JobsChartDay[] {
  const out: JobsChartDay[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    out.push({ key: dayKeyJakarta(d), label: shortDayLabelJakarta(d) });
  }
  return out;
}

export function earliestWindowStart(): Date {
  // margin aman 8 hari ke belakang, supaya query tidak terlalu ketat di batas zona waktu
  return new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
}

export function buildJobCountsByTechDay(
  tasks: { assignedToId: string; scheduledDate: Date }[],
  days: JobsChartDay[]
): Record<string, number[]> {
  const byTechDay: Record<string, Record<string, number>> = {};
  for (const t of tasks) {
    const k = dayKeyJakarta(t.scheduledDate);
    byTechDay[t.assignedToId] = byTechDay[t.assignedToId] || {};
    byTechDay[t.assignedToId][k] = (byTechDay[t.assignedToId][k] || 0) + 1;
  }
  const result: Record<string, number[]> = {};
  for (const userId of Object.keys(byTechDay)) {
    result[userId] = days.map((d) => byTechDay[userId][d.key] || 0);
  }
  return result;
}
