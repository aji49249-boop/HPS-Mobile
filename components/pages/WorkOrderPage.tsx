import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatusBadge from "@/components/StatusBadge";
import WorkOrderForm from "@/components/WorkOrderForm";
import CancelTaskButton from "@/components/CancelTaskButton";
import TaskLocationEditor from "@/components/TaskLocationEditor";

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default async function WorkOrderPage({ role }: { role: "KORDINATOR" | "ADMIN" }) {
  const session = await auth();
  const user = session!.user as any;

  const [technicians, customers, jasaList, sparepartList, tasks] = await Promise.all([
    prisma.user.findMany({
      where: { role: "HPS", active: true },
      orderBy: { hpsNumber: "asc" },
      select: { id: true, name: true, hpsNumber: true, plate: true },
    }),
    prisma.customer.findMany({ include: { vehicles: true }, orderBy: { name: "asc" } }),
    prisma.jasa.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.sparepart.findMany({
      orderBy: { name: "asc" },
      include: { stocks: { select: { qty: true, userId: true } } },
    }),
    prisma.task.findMany({
      include: {
        assignedTo: { select: { id: true, name: true, hpsNumber: true, plate: true } },
        customer: true,
        vehicle: true,
        report: true,
      },
      orderBy: { scheduledDate: "desc" },
    }),
  ]);

  return (
    <AppShell
      name={user.name}
      role={role}
      pageTitle="Work Order"
      pageSubtitle="Kelola antrian dan perbaikan kendaraan"
    >
      <div className="space-y-6">
        <WorkOrderForm
          technicians={technicians}
          customers={customers}
          jasaList={jasaList}
          sparepartList={sparepartList}
        />

        <div className="card overflow-x-auto">
          <table className="w-full text-sm data-table">
            <thead>
              <tr className="text-left">
                <th className="py-2 pr-3">Tugas</th>
                <th className="py-2 pr-3">Teknisi</th>
                <th className="py-2 pr-3">Customer / Kendaraan</th>
                <th className="py-2 pr-3">Jadwal</th>
                <th className="py-2 pr-3">Lokasi</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Laporan</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2 pr-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-6 text-center" style={{ color: "var(--text-faint)" }}>
                    Belum ada Work Order.
                  </td>
                </tr>
              )}
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 pr-3">{t.title}</td>
                  <td className="py-2 pr-3">
                    {t.assignedTo.name}
                    {(t.assignedTo as any).plate ? ` · ${(t.assignedTo as any).plate}` : ""}
                  </td>
                  <td className="py-2 pr-3">
                    {t.customer?.name ?? "-"}
                    {t.vehicle ? ` / ${t.vehicle.plateNumber}` : ""}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {new Date(t.scheduledDate).toLocaleDateString("id-ID")}
                  </td>
                  <td className="py-2 pr-3">
                    <TaskLocationEditor taskId={t.id} locationUrl={(t as any).locationUrl} />
                  </td>
                  <td className="py-2 pr-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="py-2 pr-3">
                    {t.report ? <StatusBadge status={t.report.status} /> : "-"}
                  </td>
                  <td className="py-2 pr-3">{formatRupiah(t.grandTotal)}</td>
                  <td className="py-2 pr-3">
                    {t.status === "SCHEDULED" || t.status === "IN_PROGRESS" ? (
                      <CancelTaskButton taskId={t.id} title={t.title} />
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
