import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import ReportReview from "@/components/ReportReview";
import StatCard from "@/components/StatCard";
import JobsBarChart from "@/components/JobsBarChart";
import { buildJobCountsByTechDay, earliestWindowStart, last7DaysJakarta } from "@/lib/jobsChart";

export default async function ApprovalPage({ role }: { role: "KORDINATOR" | "ADMIN" }) {
  const session = await auth();
  const user = session!.user as any;

  const days = last7DaysJakarta();

  const [pendingReports, approvedCount, rejectedRecently, technicians, recentTasks] = await Promise.all([
    prisma.report.findMany({
      where: { status: "PENDING" },
      include: {
        task: { include: { customer: true, vehicle: true } },
        // password sengaja tidak di-select agar tidak terkirim ke client (ReportReview)
        submittedBy: { select: { id: true, name: true, hpsNumber: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.report.count({ where: { status: "APPROVED" } }),
    prisma.task.count({ where: { status: "IN_PROGRESS" } }),
    prisma.user.findMany({
      where: { role: "HPS", active: true },
      orderBy: { hpsNumber: "asc" },
      select: { id: true, name: true, plate: true },
    }),
    prisma.task.findMany({
      where: { scheduledDate: { gte: earliestWindowStart() } },
      select: { assignedToId: true, scheduledDate: true },
    }),
  ]);

  const countsByTechDay = buildJobCountsByTechDay(recentTasks, days);

  return (
    <AppShell
      name={user.name}
      role={role}
      pageTitle="Laporan & Approval"
      pageSubtitle="Review laporan pekerjaan yang dikirim teknisi"
    >
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        <StatCard label="Menunggu Review" value={pendingReports.length} icon="⏳" tone="warning" />
        <StatCard label="Total Disetujui" value={approvedCount} icon="✅" />
        <StatCard label="Sedang Direvisi/Dikerjakan" value={rejectedRecently} icon="🔧" tone="neutral" />
      </div>

      <div className="space-y-3">
        {pendingReports.length === 0 && (
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>
            Tidak ada laporan yang perlu direview saat ini.
          </p>
        )}
        {pendingReports.map((r) => (
          <ReportReview key={r.id} report={r} />
        ))}
      </div>

      <JobsBarChart technicians={technicians} days={days} countsByTechDay={countsByTechDay} />
    </AppShell>
  );
}
