"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const TZ = "Asia/Jakarta";

type Technician = { id: string; name: string; hpsNumber: number | null; plate: string | null };
type TowingActivity = {
  id: string;
  customerName: string;
  vehicleInfo: string;
  fromLocation: string;
  toLocation: string;
  startTime: string;
  endTime: string | null;
  technicianId: string | null;
  technician: { id: string; name: string; hpsNumber: number | null } | null;
  cost: number | null;
  notes: string | null;
  createdBy: { id: string; name: string } | null;
};

function technicianLabel(t: Technician) {
  return t.plate ? `${t.name} · ${t.plate}` : t.name;
}

function dayKey(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
}

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    timeZone: TZ,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function timeLabel(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleTimeString("id-ID", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

// Konversi Date -> value yang dipahami <input type="datetime-local"> (jam lokal Jakarta).
function toDatetimeLocal(d: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export default function TowingManager({
  technicians,
  activities,
}: {
  technicians: Technician[];
  activities: TowingActivity[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editingEndFor, setEditingEndFor] = useState<string | null>(null);
  const [endDraft, setEndDraft] = useState("");

  const now = useMemo(() => toDatetimeLocal(new Date()), []);

  async function addActivity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const startTimeLocal = fd.get("startTime") as string;
    const endTimeLocal = fd.get("endTime") as string;
    const res = await fetch("/api/towing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: fd.get("customerName"),
        vehicleInfo: fd.get("vehicleInfo"),
        fromLocation: fd.get("fromLocation"),
        toLocation: fd.get("toLocation"),
        startTime: startTimeLocal ? new Date(startTimeLocal).toISOString() : null,
        endTime: endTimeLocal ? new Date(endTimeLocal).toISOString() : null,
        technicianId: fd.get("technicianId") || null,
        cost: fd.get("cost") || null,
        notes: fd.get("notes") || null,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal menyimpan aktivitas towing.");
      return;
    }
    e.currentTarget.reset();
    setOpen(false);
    router.refresh();
  }

  async function saveEndTime(id: string) {
    if (!endDraft) return;
    await fetch(`/api/towing/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endTime: new Date(endDraft).toISOString() }),
    });
    setEditingEndFor(null);
    setEndDraft("");
    router.refresh();
  }

  async function deleteActivity(id: string) {
    if (!confirm("Hapus catatan towing ini?")) return;
    await fetch(`/api/towing/${id}`, { method: "DELETE" });
    router.refresh();
  }

  // Kelompokkan per tanggal (zona waktu Jakarta), urutan tanggal terbaru dulu,
  // tapi di dalam satu tanggal diurutkan dari jam paling pagi.
  const groups = useMemo(() => {
    const map = new Map<string, TowingActivity[]>();
    for (const a of activities) {
      const key = dayKey(a.startTime);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    const keys = Array.from(map.keys()).sort((a, b) => (a < b ? 1 : -1));
    return keys.map((key) => ({
      key,
      label: dayLabel(map.get(key)![0].startTime),
      items: map.get(key)!.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
    }));
  }, [activities]);

  return (
    <div className="space-y-5">
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-primary text-sm">
          + Catat Towing Baru
        </button>
      ) : (
        <form onSubmit={addActivity} className="card space-y-3">
          <p className="text-sm font-semibold">Catat Aktivitas Towing</p>
          <div className="grid md:grid-cols-2 gap-3">
            <input name="customerName" required placeholder="Nama pelanggan" className="input" />
            <input name="vehicleInfo" required placeholder="Kendaraan (mis. Avanza · B 1234 ABC)" className="input" />
            <input name="fromLocation" required placeholder="Lokasi jemput" className="input" />
            <input name="toLocation" required placeholder="Lokasi tujuan" className="input" />
            <div>
              <label className="label">Jam Mulai *</label>
              <input name="startTime" required type="datetime-local" defaultValue={now} className="input" />
            </div>
            <div>
              <label className="label">Jam Selesai (opsional)</label>
              <input name="endTime" type="datetime-local" className="input" />
            </div>
            <select name="technicianId" className="input" defaultValue="">
              <option value="">- Petugas Towing (opsional) -</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {technicianLabel(t)}
                </option>
              ))}
            </select>
            <input name="cost" type="number" placeholder="Biaya towing (Rp, opsional)" className="input" />
          </div>
          <input name="notes" placeholder="Catatan tambahan (opsional)" className="input" />
          {error && (
            <p className="text-xs" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              Simpan
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary text-xs">
              Batal
            </button>
          </div>
        </form>
      )}

      {groups.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--text-faint)" }}>
          Belum ada aktivitas towing yang dicatat.
        </p>
      ) : (
        groups.map((g) => (
          <section key={g.key}>
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                {g.label}
              </h2>
              <p className="text-xs font-semibold" style={{ color: "var(--c-blue)" }}>
                Total Towing: {g.items.length}
              </p>
            </div>
            <div className="space-y-2">
              {g.items.map((a) => (
                <div key={a.id} className="card">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                        🕐 {timeLabel(a.startTime)}
                        {a.endTime ? ` – ${timeLabel(a.endTime)}` : ""}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {a.customerName} &middot; {a.vehicleInfo}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-faint)" }}>
                        {a.fromLocation} → {a.toLocation}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-faint)" }}>
                        Petugas: {a.technician ? technicianLabel(a.technician as any) : "-"}
                        {a.cost ? ` · Biaya: ${formatRupiah(a.cost)}` : ""}
                      </p>
                      {a.notes && (
                        <p className="text-xs mt-1" style={{ color: "var(--text)" }}>
                          Catatan: {a.notes}
                        </p>
                      )}
                      {!a.endTime &&
                        (editingEndFor === a.id ? (
                          <div className="flex items-center gap-2 mt-2">
                            <input
                              type="datetime-local"
                              className="input !py-0.5 !px-1 text-[11px]"
                              value={endDraft}
                              onChange={(e) => setEndDraft(e.target.value)}
                            />
                            <button
                              onClick={() => saveEndTime(a.id)}
                              className="text-xs underline"
                              style={{ color: "var(--c-green)" }}
                            >
                              Simpan
                            </button>
                            <button
                              onClick={() => setEditingEndFor(null)}
                              className="text-xs underline"
                              style={{ color: "var(--text-faint)" }}
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingEndFor(a.id);
                              setEndDraft(toDatetimeLocal(new Date()));
                            }}
                            className="text-xs underline mt-2"
                            style={{ color: "var(--c-blue)" }}
                          >
                            + Isi Jam Selesai
                          </button>
                        ))}
                    </div>
                    <button
                      onClick={() => deleteActivity(a.id)}
                      className="text-xs underline shrink-0"
                      style={{ color: "var(--danger)" }}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
