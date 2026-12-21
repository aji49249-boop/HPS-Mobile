import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import TowingManager from "@/components/TowingManager";

const TZ = "Asia/Jakarta";

function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

export default async function TowingPage({ role }: { role: "KORDINATOR" | "ADMIN" }) {
  const session = await auth();
  const user = session!.user as any;

  const [technicians, activities] = await Promise.all([
    prisma.user.findMany({
      where: { role: "HPS", active: true },
      orderBy: { hpsNumber: "asc" },
      select: { id: true, name: true, hpsNumber: true, plate: true },
    }),
    prisma.towingActivity.findMany({
      include: {
        technician: { select: { id: true, name: true, hpsNumber: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { startTime: "desc" },
    }),
  ]);

  const todayKey = dayKey(new Date());
  const monthKey = todayKey.slice(0, 7); // yyyy-mm

  const totalHariIni = activities.filter((a) => dayKey(new Date(a.startTime)) === todayKey).length;
  const activitiesBulanIni = activities.filter((a) => dayKey(new Date(a.startTime)).slice(0, 7) === monthKey);
  const totalBulanIni = activitiesBulanIni.length;
  const totalBiayaBulanIni = activitiesBulanIni.reduce((sum, a) => sum + (a.cost || 0), 0);

  return (
    <AppShell
      name={user.name}
      role={role}
      pageTitle="Aktivitas Towing"
      pageSubtitle="Catatan mobil derek — total towing per tanggal beserta jam-jamnya"
    >
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        <StatCard label="Total Towing Hari Ini" value={totalHariIni} icon="🚛" tone="c-blue" />
        <StatCard label="Total Towing Bulan Ini" value={totalBulanIni} icon="📅" tone="c-purple" />
        <StatCard
          label="Total Biaya Towing Bulan Ini"
          value={"Rp " + totalBiayaBulanIni.toLocaleString("id-ID")}
          icon="💰"
          tone="c-green"
        />
      </div>

      <TowingManager technicians={technicians} activities={JSON.parse(JSON.stringify(activities))} />
    </AppShell>
  );
}
