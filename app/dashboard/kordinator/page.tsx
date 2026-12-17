import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";
import ProfileCard from "@/components/ProfileCard";

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default async function KordinatorDashboard() {
  const session = await auth();
  const user = session!.user as any;
  const me = await prisma.user.findUnique({ where: { id: user.id } });

  const [technicians, tasks, pendingCount] = await Promise.all([
    prisma.user.findMany({
      where: { role: "HPS", active: true },
      orderBy: { hpsNumber: "asc" },
      select: { id: true, name: true, hpsNumber: true },
    }),
    prisma.task.findMany({
      include: { assignedTo: true },
      orderBy: { scheduledDate: "desc" },
    }),
    prisma.report.count({ where: { status: "PENDING" } }),
  ]);

  const statusCount = {
    SCHEDULED: tasks.filter((t) => t.status === "SCHEDULED").length,
    IN_PROGRESS: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    DONE: tasks.filter((t) => t.status === "DONE").length,
  };
  const omzet = tasks.filter((t) => t.status === "DONE").reduce((s, t) => s + t.grandTotal, 0);

  const perTech = technicians.map((t) => {
    const tTasks = tasks.filter((x) => x.assignedToId === t.id);
    return {
      ...t,
      total: tTasks.length,
      done: tTasks.filter((x) => x.status === "DONE").length,
      active: tTasks.filter((x) => x.status === "SCHEDULED" || x.status === "IN_PROGRESS").length,
    };
  });

  return (
    <AppShell
      name={user.name}
      role="KORDINATOR"
      pageTitle="Dashboard Overview"
      pageSubtitle="Pantau performa bengkel berdasarkan waktu"
    >
      {me && (
        <ProfileCard
          name={me.name}
          roleLabel="Koordinator HPS"
          phone={me.phone}
          photoUrl={me.photoUrl}
          active={me.active}
        />
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Omzet (WO Selesai)" value={formatRupiah(omzet)} icon="💰" />
        <StatCard label="Terjadwal" value={statusCount.SCHEDULED} icon="🗓️" tone="neutral" />
        <StatCard label="Dikerjakan" value={statusCount.IN_PROGRESS} icon="🔧" />
        <StatCard label="Menunggu Review" value={pendingCount} icon="⏳" tone="warning" />
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text)" }}>
          Performa Tim
        </h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-5 gap-3">
          {perTech.map((t) => (
            <div key={t.id} className="card">
              <p className="text-sm font-semibold">
                {t.name} {t.hpsNumber ? `· HPS ${t.hpsNumber}` : ""}
              </p>
              <div className="mt-2 text-xs space-y-0.5" style={{ color: "var(--text-muted)" }}>
                <p>Aktif: {t.active}</p>
                <p>Selesai: {t.done}</p>
                <p>Total: {t.total}</p>
              </div>
            </div>
          ))}
          {perTech.length === 0 && (
            <p className="text-sm" style={{ color: "var(--text-faint)" }}>
              Belum ada teknisi aktif.
            </p>
          )}
        </div>
      </section>
    </AppShell>
  );
}
