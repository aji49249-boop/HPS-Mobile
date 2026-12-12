import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatusBadge from "@/components/StatusBadge";
import StatCard from "@/components/StatCard";
import TaskActions from "./TaskActions";
import TaskItemsPanel from "@/components/TaskItemsPanel";

export default async function HpsDashboard() {
  const session = await auth();
  const user = session!.user as any;

  const [tasks, jasaList, sparepartList] = await Promise.all([
    prisma.task.findMany({
      where: { assignedToId: user.id },
      include: {
        customer: true,
        vehicle: true,
        report: true,
        jasaItems: { include: { jasa: true } },
        spareparts: { include: { sparepart: true } },
      },
      orderBy: { scheduledDate: "desc" },
    }),
    prisma.jasa.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.sparepart.findMany({ orderBy: { name: "asc" } }),
  ]);

  const upcoming = tasks.filter((t) => t.status !== "DONE" && t.status !== "CANCELLED");
  const doneCount = tasks.filter((t) => t.status === "DONE").length;
  const approvedCount = tasks.filter((t) => t.report?.status === "APPROVED").length;

  return (
    <AppShell
      name={user.name}
      role="HPS"
      hpsNumber={user.hpsNumber}
      pageTitle="Dashboard Teknisi"
      pageSubtitle="Pantau tugas servis Anda hari ini"
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Tugas Aktif" value={upcoming.length} icon="🔧" />
        <StatCard label="Selesai" value={doneCount} icon="✅" />
        <StatCard label="Disetujui" value={approvedCount} icon="👍" />
        <StatCard label="Total Tugas" value={tasks.length} icon="📋" tone="neutral" />
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text)" }}>
          Tugas Berjalan
        </h2>
        <div className="space-y-3">
          {upcoming.length === 0 && (
            <p className="text-sm" style={{ color: "var(--text-faint)" }}>
              Tidak ada tugas aktif saat ini.
            </p>
          )}
          {upcoming.map((t) => (
            <div key={t.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{t.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {t.customer?.name ?? "-"} &middot;{" "}
                    {t.vehicle ? `${t.vehicle.model} (${t.vehicle.plateNumber})` : "-"}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-faint)" }}>
                    Jadwal: {new Date(t.scheduledDate).toLocaleString("id-ID")}
                  </p>
                  {t.complaint && (
                    <p className="text-xs mt-2" style={{ color: "var(--text)" }}>
                      Keluhan: {t.complaint}
                    </p>
                  )}
                </div>
                <StatusBadge status={t.status} />
              </div>
              <TaskItemsPanel task={t} jasaList={jasaList} sparepartList={sparepartList} />
              <TaskActions task={t} />
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
