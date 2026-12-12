import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatusBadge from "@/components/StatusBadge";

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default async function RiwayatPage() {
  const session = await auth();
  const user = session!.user as any;

  const history = await prisma.task.findMany({
    where: {
      assignedToId: user.id,
      status: { in: ["DONE", "CANCELLED"] },
    },
    include: { customer: true, vehicle: true, report: true },
    orderBy: { scheduledDate: "desc" },
  });

  return (
    <AppShell
      name={user.name}
      role="HPS"
      hpsNumber={user.hpsNumber}
      pageTitle="Riwayat"
      pageSubtitle="Daftar tugas yang sudah selesai atau dibatalkan"
    >
      <div className="space-y-2">
        {history.length === 0 && (
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>
            Belum ada riwayat.
          </p>
        )}
        {history.map((t) => (
          <div key={t.id} className="card flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{t.title}</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {t.vehicle?.plateNumber ?? "-"} &middot;{" "}
                {new Date(t.scheduledDate).toLocaleDateString("id-ID")} &middot;{" "}
                {formatRupiah(t.grandTotal)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={t.status} />
              {t.report && <StatusBadge status={t.report.status} />}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
