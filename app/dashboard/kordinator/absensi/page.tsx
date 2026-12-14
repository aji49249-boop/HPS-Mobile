import { auth } from "@/auth";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import AttendanceCalendar from "@/components/AttendanceCalendar";
import { getAttendancePageData } from "@/lib/attendanceData";
import { monthKeyNow, teamTargetWorkDays } from "@/lib/attendance";

export default async function KordinatorAbsensi({
  searchParams,
}: {
  searchParams: { month?: string };
}) {
  const session = await auth();
  const user = session!.user as any;

  const month = searchParams?.month || monthKeyNow();
  const { technicians, records, summaries, unitsCompleted } = await getAttendancePageData(month);

  const target = teamTargetWorkDays(
    month,
    technicians.map((t) => t.id),
    records
  );
  const totalHariKerjaTim = technicians.reduce((a, t) => a + (summaries[t.id]?.H || 0), 0);
  const rataKehadiran = technicians.length
    ? Math.round(technicians.reduce((a, t) => a + (summaries[t.id]?.pct || 0), 0) / technicians.length)
    : 0;
  const sortedByHadir = [...technicians].sort((a, b) => (summaries[b.id]?.H || 0) - (summaries[a.id]?.H || 0));
  const teraktif = sortedByHadir[0];
  const perluPerhatian = [...technicians]
    .filter((t) => (summaries[t.id]?.A || 0) > 0)
    .sort((a, b) => (summaries[b.id]?.A || 0) - (summaries[a.id]?.A || 0))[0];

  function techLabel(t: { name: string; plate: string | null } | undefined) {
    if (!t) return "-";
    return t.plate ? `${t.name} · ${t.plate}` : t.name;
  }

  return (
    <AppShell
      name={user.name}
      role="KORDINATOR"
      pageTitle="Absensi Petugas"
      pageSubtitle="Rekap kehadiran harian teknisi HPS — dipakai untuk menghitung performa & jumlah hari kerja di akhir bulan"
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Target Hari Kerja Bulan Ini" value={target} icon="📅" tone="c-blue" />
        <StatCard label="Total Hari Kerja Tim" value={totalHariKerjaTim} icon="✅" tone="c-green" />
        <StatCard label="Rata-rata Kehadiran" value={`${rataKehadiran}%`} icon="📊" />
        <StatCard
          label={perluPerhatian ? "Perlu Perhatian" : "Paling Aktif"}
          value={perluPerhatian ? techLabel(perluPerhatian) : techLabel(teraktif)}
          icon={perluPerhatian ? "⚠️" : "🏆"}
          tone={perluPerhatian ? "danger" : "c-purple"}
        />
      </div>

      <AttendanceCalendar
        basePath="/dashboard/kordinator/absensi"
        month={month}
        technicians={technicians}
        records={records}
        summaries={summaries}
        unitsCompleted={unitsCompleted}
      />
    </AppShell>
  );
}
