const styles: Record<string, string> = {
  SCHEDULED: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  DONE: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};

const labels: Record<string, string> = {
  SCHEDULED: "Terjadwal",
  IN_PROGRESS: "Dikerjakan",
  DONE: "Selesai",
  CANCELLED: "Dibatalkan",
  PENDING: "Menunggu Review",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${styles[status] ?? "bg-slate-100 text-slate-700"}`}>
      {labels[status] ?? status}
    </span>
  );
}
