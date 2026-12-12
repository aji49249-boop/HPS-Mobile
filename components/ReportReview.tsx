"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ReportReview({ report }: { report: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");
  const [showPhotos, setShowPhotos] = useState(false);

  async function act(status: "APPROVED" | "REJECTED") {
    setLoading(true);
    await fetch(`/api/reports/${report.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, reviewNotes }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">{report.task.title}</p>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Teknisi: {report.submittedBy.name}
            {report.submittedBy.hpsNumber ? ` (HPS ${report.submittedBy.hpsNumber})` : ""}
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {report.task.customer?.name ?? "-"} &middot;{" "}
            {report.task.vehicle ? `${report.task.vehicle.model} (${report.task.vehicle.plateNumber})` : "-"}
          </p>
        </div>
        <span className="text-xs" style={{ color: "var(--text-faint)" }}>
          {new Date(report.createdAt).toLocaleString("id-ID")}
        </span>
      </div>

      {report.notes && <p className="text-sm mt-3" style={{ color: "var(--text)" }}>{report.notes}</p>}

      {report.photos?.length > 0 && (
        <div className="mt-2">
          <button onClick={() => setShowPhotos((s) => !s)} className="text-xs underline" style={{ color: "var(--accent)" }}>
            {showPhotos ? "Sembunyikan foto" : `Lihat ${report.photos.length} foto`}
          </button>
          {showPhotos && (
            <div className="flex gap-2 flex-wrap mt-2">
              {report.photos.map((p: string, i: number) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={p} alt="bukti" className="w-20 h-20 object-cover rounded-md border" />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 border-t pt-3 space-y-2" style={{ borderColor: "var(--card-border)" }}>
        <textarea
          className="input"
          rows={2}
          placeholder="Catatan review (opsional)"
          value={reviewNotes}
          onChange={(e) => setReviewNotes(e.target.value)}
        />
        <div className="flex gap-2">
          <button onClick={() => act("APPROVED")} disabled={loading} className="btn-primary text-xs">
            Setujui
          </button>
          <button onClick={() => act("REJECTED")} disabled={loading} className="btn-danger text-xs">
            Tolak &amp; Minta Revisi
          </button>
        </div>
      </div>
    </div>
  );
}
