"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TaskActions({ task }: { task: any }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function startWork() {
    setLoading(true);
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "IN_PROGRESS" }),
    });
    setLoading(false);
    router.refresh();
  }

  async function cancelTask() {
    const ok = window.confirm(`Batalkan tugas "${task.title}"? Tindakan ini tidak bisa diurungkan.`);
    if (!ok) return;
    setLoading(true);
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    setLoading(false);
    router.refresh();
  }

  async function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const readers = files.map(
      (f) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(f);
        })
    );
    const results = await Promise.all(readers);
    setPhotos((prev) => [...prev, ...results]);
  }

  async function submitReport() {
    setLoading(true);
    setError("");
    const res = await fetch(`/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id, notes, photos }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal mengirim laporan.");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  if (task.status === "SCHEDULED") {
    return (
      <div className="mt-3 flex gap-2">
        <button onClick={startWork} disabled={loading} className="btn-primary text-xs">
          {loading ? "Memproses..." : "Mulai Kerjakan"}
        </button>
        <button
          onClick={cancelTask}
          disabled={loading}
          className="rounded-md px-3 py-1.5 text-xs font-semibold bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    );
  }

  if (task.status === "IN_PROGRESS") {
    return (
      <div className="mt-3">
        {!open ? (
          <button onClick={() => setOpen(true)} className="btn-primary text-xs">
            Isi Laporan Pekerjaan
          </button>
        ) : (
          <div className="space-y-3 mt-2 border-t pt-3" style={{ borderColor: "var(--card-border)" }}>
            <div>
              <label className="label">Catatan pekerjaan</label>
              <textarea
                className="input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Jelaskan pekerjaan yang dilakukan, sparepart yang dipakai, kondisi kendaraan, dll."
              />
            </div>
            <div>
              <label className="label">Foto bukti pekerjaan</label>
              <input type="file" accept="image/*" multiple onChange={onPhotoChange} className="text-xs" />
              {photos.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt="bukti" className="w-14 h-14 object-cover rounded-md border" />
                  ))}
                </div>
              )}
            </div>
            {error && <p className="text-xs" style={{ color: "var(--danger)" }}>{error}</p>}
            <div className="flex gap-2">
              <button onClick={submitReport} disabled={loading} className="btn-primary text-xs">
                {loading ? "Mengirim..." : "Kirim Laporan"}
              </button>
              <button onClick={() => setOpen(false)} className="btn-secondary text-xs">
                Batal
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
