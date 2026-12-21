"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TOWING_DAILY_QUOTA } from "@/lib/towing";

const TZ = "Asia/Jakarta";
const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

type TowingActivity = {
  id: string;
  customerName: string;
  vehicleInfo: string;
  fromLocation: string;
  toLocation: string;
  startTime: string;
  endTime: string | null;
  salesmanName: string | null;
  cost: number | null;
  notes: string | null;
};

// Kunci tanggal yyyy-mm-dd berdasarkan zona waktu Jakarta (bukan zona waktu browser/server).
function dayKey(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
}

function dayLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  // Dibuat dari komponen tanggal Jakarta (dayKey), jadi aman dipakai sebagai Date lokal biasa.
  const dateObj = new Date(y, m - 1, d);
  return `${HARI[dateObj.getDay()]}, ${d} ${BULAN[m - 1]} ${y}`;
}

function timeLabel(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleTimeString("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
}

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

// Konversi Date -> value <input type="datetime-local"> dalam jam Jakarta.
function toDatetimeLocal(d: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export default function TowingManager({ activities }: { activities: TowingActivity[] }) {
  const router = useRouter();
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingEndFor, setEditingEndFor] = useState<string | null>(null);
  const [endDraft, setEndDraft] = useState("");

  const now = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => dayKey(now.toISOString()), [now]);
  const [viewYear, setViewYear] = useState(() => Number(todayKey.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayKey.slice(5, 7)) - 1); // 0-based
  const [selectedKey, setSelectedKey] = useState(todayKey);

  // Kelompokkan semua aktivitas per tanggal (zona waktu Jakarta).
  const byDate = useMemo(() => {
    const map = new Map<string, TowingActivity[]>();
    for (const a of activities) {
      const key = dayKey(a.startTime);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    }
    return map;
  }, [activities]);

  const groups = useMemo(() => {
    const keys = Array.from(byDate.keys()).sort((a, b) => (a < b ? 1 : -1));
    return keys.map((key) => ({ key, label: dayLabel(key), items: byDate.get(key)! }));
  }, [byDate]);

  function changeMonth(delta: number) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setViewMonth(m);
    setViewYear(y);
  }

  function selectDay(key: string) {
    setSelectedKey(key);
    setShowForm(false);
  }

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
        salesmanName: fd.get("salesmanName") || null,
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
    setShowForm(false);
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

  function renderEntryCard(a: TowingActivity) {
    return (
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
              Salesman: {a.salesmanName || "-"}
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
                  <button onClick={() => saveEndTime(a.id)} className="text-xs underline" style={{ color: "var(--c-green)" }}>
                    Simpan
                  </button>
                  <button onClick={() => setEditingEndFor(null)} className="text-xs underline" style={{ color: "var(--text-faint)" }}>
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
          <button onClick={() => deleteActivity(a.id)} className="text-xs underline shrink-0" style={{ color: "var(--danger)" }}>
            Hapus
          </button>
        </div>
      </div>
    );
  }

  function renderForm(defaultDateKey: string) {
    const [y, m, d] = defaultDateKey.split("-");
    const defaultStart = `${y}-${m}-${d}T09:00`;
    return (
      <form onSubmit={addActivity} className="card space-y-3 mb-3">
        <p className="text-sm font-semibold">Catat Aktivitas Towing — {dayLabel(defaultDateKey)}</p>
        <div className="grid md:grid-cols-2 gap-3">
          <input name="customerName" required placeholder="Nama pelanggan" className="input" />
          <input name="vehicleInfo" required placeholder="Kendaraan (mis. Avanza · B 1234 ABC)" className="input" />
          <input name="fromLocation" required placeholder="Lokasi jemput" className="input" />
          <input name="toLocation" required placeholder="Lokasi tujuan" className="input" />
          <div>
            <label className="label">Jam Mulai *</label>
            <input name="startTime" required type="datetime-local" defaultValue={defaultStart} className="input" />
          </div>
          <div>
            <label className="label">Jam Selesai (opsional)</label>
            <input name="endTime" type="datetime-local" className="input" />
          </div>
          <input name="salesmanName" placeholder="Nama salesman (opsional)" className="input" />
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
          <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-xs">
            Batal
          </button>
        </div>
      </form>
    );
  }

  // ---- Kalender bulanan ----
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(firstWeekday).fill(null)];
  for (let day = 1; day <= totalDays; day++) {
    const key = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push(key);
  }

  const selectedItems = byDate.get(selectedKey) || [];

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button
          onClick={() => setView("calendar")}
          className="text-xs font-semibold rounded-full px-3.5 py-1.5"
          style={
            view === "calendar"
              ? { background: "var(--accent)", color: "#fff" }
              : { background: "var(--input-bg)", color: "var(--text-muted)", border: "1px solid var(--card-border)" }
          }
        >
          📅 Kalender
        </button>
        <button
          onClick={() => setView("list")}
          className="text-xs font-semibold rounded-full px-3.5 py-1.5"
          style={
            view === "list"
              ? { background: "var(--accent)", color: "#fff" }
              : { background: "var(--input-bg)", color: "var(--text-muted)", border: "1px solid var(--card-border)" }
          }
        >
          📋 Daftar
        </button>
      </div>

      {view === "calendar" ? (
        <>
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold">
                {BULAN[viewMonth]} {viewYear}
              </p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => changeMonth(-1)}
                  className="w-7 h-7 rounded-lg text-sm"
                  style={{ background: "var(--input-bg)", border: "1px solid var(--card-border)", color: "var(--text)" }}
                >
                  ‹
                </button>
                <button
                  onClick={() => changeMonth(1)}
                  className="w-7 h-7 rounded-lg text-sm"
                  style={{ background: "var(--input-bg)", border: "1px solid var(--card-border)", color: "var(--text)" }}
                >
                  ›
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 mb-1.5">
              {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((h) => (
                <span key={h} className="text-center text-[10px] font-bold uppercase" style={{ color: "var(--text-faint)" }}>
                  {h}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((key, idx) => {
                if (!key) return <div key={idx} className="invisible" />;
                const items = byDate.get(key) || [];
                const dayNum = Number(key.slice(8, 10));
                const isSelected = key === selectedKey;
                const isToday = key === todayKey;
                return (
                  <button
                    key={key}
                    onClick={() => selectDay(key)}
                    className="text-left rounded-lg p-1.5 flex flex-col gap-0.5"
                    style={{
                      minHeight: 66,
                      background: "var(--input-bg)",
                      border: isSelected ? "1px solid var(--accent)" : "1px solid var(--card-border)",
                      boxShadow: isSelected ? "0 0 0 1px var(--accent)" : "none",
                    }}
                  >
                    <span className="text-xs font-extrabold" style={{ color: isToday ? "var(--accent)" : "var(--text)" }}>
                      {dayNum}
                    </span>
                    {items.length > 0 && (
                      <>
                        <span
                          className="self-start text-[10px] font-extrabold rounded-full px-1.5"
                          style={{
                            background: items.length >= TOWING_DAILY_QUOTA ? "var(--danger)" : "var(--c-blue)",
                            color: "#fff",
                          }}
                        >
                          Total: {items.length}
                        </span>
                        {items.slice(0, 2).map((a) => (
                          <span key={a.id} className="text-[9.5px] truncate" style={{ color: "var(--text-muted)" }}>
                            {timeLabel(a.startTime)} {a.salesmanName ? a.salesmanName.split(" ")[0] : "-"}
                          </span>
                        ))}
                        {items.length > 2 && (
                          <span className="text-[9.5px]" style={{ color: "var(--text-faint)" }}>
                            +{items.length - 2} lagi
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <section>
            <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                  {dayLabel(selectedKey)}
                </h2>
                <span className="text-xs font-semibold" style={{ color: "var(--c-blue)" }}>
                  Total Towing: {selectedItems.length}
                </span>
              </div>
              {!showForm &&
                (selectedItems.length < TOWING_DAILY_QUOTA ? (
                  <button onClick={() => setShowForm(true)} className="btn-primary text-xs">
                    + Catat Towing
                  </button>
                ) : (
                  <span className="text-xs font-semibold" style={{ color: "var(--danger)" }}>
                    Jatah towing tanggal ini sudah terpakai (maks. {TOWING_DAILY_QUOTA}/hari)
                  </span>
                ))}
            </div>

            {showForm && selectedItems.length < TOWING_DAILY_QUOTA && renderForm(selectedKey)}

            <div className="space-y-2">
              {selectedItems.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--text-faint)" }}>
                  Tidak ada aktivitas towing di tanggal ini.
                </p>
              ) : (
                selectedItems.map(renderEntryCard)
              )}
            </div>
          </section>
        </>
      ) : (
        <>
          {!showForm ? (
            (byDate.get(todayKey) || []).length < TOWING_DAILY_QUOTA ? (
              <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
                + Catat Towing Baru
              </button>
            ) : (
              <p className="text-xs font-semibold" style={{ color: "var(--danger)" }}>
                Jatah towing hari ini sudah terpakai (maks. {TOWING_DAILY_QUOTA}/hari). Pilih tanggal lain di tab
                Kalender.
              </p>
            )
          ) : (
            renderForm(todayKey)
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
                <div className="space-y-2">{g.items.map(renderEntryCard)}</div>
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
}
