import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatCard from "@/components/StatCard";

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default async function AdminDashboard() {
  const session = await auth();
  const user = session!.user as any;

  const LOW_STOCK = 3;
  const [userCount, customers, lowStockCount, tasks, pendingReportCount] = await Promise.all([
    prisma.user.count(),
    prisma.customer.findMany({ include: { vehicles: true } }),
    prisma.sparepartStock.count({ where: { qty: { lt: LOW_STOCK } } }),
    prisma.task.findMany(),
    prisma.report.count({ where: { status: "PENDING" } }),
  ]);

  const statusCount = {
    SCHEDULED: tasks.filter((t) => t.status === "SCHEDULED").length,
    IN_PROGRESS: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    DONE: tasks.filter((t) => t.status === "DONE").length,
  };
  const omzet = tasks.filter((t) => t.status === "DONE").reduce((s, t) => s + t.grandTotal, 0);
  const totalVehicles = customers.reduce((acc, c) => acc + c.vehicles.length, 0);
  const lowStock = lowStockCount;

  return (
    <AppShell
      name={user.name}
      role="ADMIN"
      pageTitle="Dashboard Overview"
      pageSubtitle="Pantau performa bengkel secara keseluruhan"
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Omzet (WO Selesai)" value={formatRupiah(omzet)} icon="💰" />
        <StatCard label="Tugas Aktif" value={statusCount.SCHEDULED + statusCount.IN_PROGRESS} icon="🔧" />
        <StatCard label="Menunggu Review" value={pendingReportCount} icon="⏳" tone="warning" />
        <StatCard label="Total User" value={userCount} icon="🔑" tone="neutral" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Pelanggan" value={customers.length} icon="👥" tone="neutral" />
        <StatCard label="Total Kendaraan" value={totalVehicles} icon="🚗" tone="neutral" />
        <StatCard label="WO Selesai" value={statusCount.DONE} icon="✅" />
        <StatCard
          label="Sparepart Stok Menipis"
          value={lowStock}
          icon="📦"
          tone={lowStock > 0 ? "danger" : "neutral"}
        />
      </div>
    </AppShell>
  );
}
