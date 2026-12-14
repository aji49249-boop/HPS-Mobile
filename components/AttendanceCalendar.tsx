"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ATTENDANCE_STATUS,
  AttendanceStatusCode,
  AttendanceSummary,
  daysInMonth,
  isSunday,
  monthLabel,
  recentMonthOptions,
  teamTargetWorkDays,
  unitTargetFromHadir,
} from "@/lib/attendance";

type Technician = {
  id: string;
  name: string;
  hpsNumber: number | null;
  plate: string | null;
};

export default function AttendanceCalendar({
  basePath,
  month,
  technicians,
  records,
  summaries,
  unitsCompleted,
}: {
  basePath: string; // mis. "/dashboard/kordinator/absensi" atau "/dashboard/admin/absensi"
  month: string; // "YYYY-MM"
  technicians: Technician[];
  records: Record<string, Record<number, AttendanceStatusCode>>; // userId -> day -> status
  summaries: Record<string, AttendanceSummary>; // userId -> ringkasan
  unitsCompleted: Record<string, number>; // userId -> jumlah Work Order DONE bulan ini
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingCell, setPendingCell] = useState<string | null>(null);
  const [holidayDay, setHolidayDay] = useState(1);
  const [markingHoliday, setMarkingHoliday] = useState(false);
  const n = daysInMonth(month);
  const target = teamTargetWorkDays(
    month,
    technicians.map((t) => t.id),
    records
  );

  function techLabel(t: Technician) {
    return t.plate ? `${t.name} · ${t.plate}` : t.name;
  }

  async function handleCellChange(userId: string, day: number, value: AttendanceStatusCode | "") {
    const cellKey = `${userId}-${day}`;
    if (pendingCell === cellKey) return; // cegah kirim dobel kalau request sebelumnya belum selesai
    const status = value === "" ? null : value;
    setPendingCell(cellKey);
    try {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, month, day, status }),
      });
    } finally {
      setPendingCell(null);
      startTransition(() => router.refresh());
    }
  }

  async function handleMarkToday() {
    await fetch("/api/attendance/mark-today", { method: "POST" });
    startTransition(() => router.refresh());
  }

  async function handleMarkHoliday() {
    setMarkingHoliday(true);
    try {
      await fetch("/api/attendance/mark-holiday", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, day: holidayDay }),
      });
    } finally {
      setMarkingHoliday(false);
      startTransition(() => router.refresh());
    }
  }

  function handleMonthChange(e: React.ChangeEvent<HTMLSelectElement>) {
    router.push(`${basePath}?month=${e.target.value}`);
  }

  const todayKey = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();

  return (
    <>
      <div className="card" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <p className="section-title" style={{ margin: 0 }}>
            Kalender Kehadiran — {monthLabel(month)}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <select className="input" style={{ width: 170 }} value={month} onChange={handleMonthChange}>
              {recentMonthOptions().map((k) => (
                <option key={k} value={k}>
                  {monthLabel(k)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-primary text-xs"
              disabled={isPending || month !== todayKey}
              onClick={handleMarkToday}
              title={month !== todayKey ? "Pilih bulan berjalan dulu untuk menandai hari ini" : undefined}
            >
              ✓ Tandai Hadir Semua — Hari Ini
            </button>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            padding: "8px 10px",
            marginBottom: 12,
            background: "var(--input-bg)",
            borderRadius: "var(--radius-sm, 8px)",
          }}
        >
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>🎌 Libur nasional / cuti bersama:</span>
          <select
            className="input"
            style={{ width: 90 }}
            value={holidayDay}
            onChange={(e) => setHolidayDay(Number(e.target.value))}
          >
            {Array.from({ length: n }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                Tgl {d}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn text-xs"
            disabled={markingHoliday || isPending}
            onClick={handleMarkHoliday}
          >
            Tandai Libur Semua Teknisi
          </button>
          <span style={{ fontSize: 11, color: "var(--text-faint)" }}>
            Menandai semua teknisi Libur di satu tanggal (mis. 25 Des) — otomatis mengurangi Target Hari Kerja Tim.
          </span>
        </div>
        <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>
          Pilih status langsung dari dropdown pada tiap tanggal — tidak perlu klik berkali-kali. Kolom merah = hari
          Minggu (libur). Tiga kolom di ujung kanan (Target Unit / Unit Dikerjakan / Pencapaian) dihitung otomatis
          per teknisi: Target Unit = {unitTargetFromHadir(1)} unit/hari × jumlah hari dia benar-benar Hadir saja
          (hari Izin/Sakit/Alpha/Libur/Cuti/hari besar tidak dihitung; kalau piket hari Minggu dan ditandai Hadir,
          ikut dihitung), Unit Dikerjakan = jumlah Work Order yang sudah selesai (DONE) bulan ini.
        </p>
        <div style={{ overflowX: "auto" }}>
          <table className="data-table" style={{ fontSize: 11 }}>
            <thead>
              <tr>
                <th style={{ whiteSpace: "nowrap" }}>Teknisi</th>
                {Array.from({ length: n }, (_, i) => i + 1).map((d) => (
                  <th
                    key={d}
                    style={{
                      textAlign: "center",
                      padding: "4px 2px",
                      fontSize: 10,
                      color: isSunday(month, d) ? "var(--danger)" : undefined,
                    }}
                  >
                    {d}
                  </th>
                ))}
                <th style={{ textAlign: "center", padding: "4px 6px", fontSize: 10, borderLeft: "1px solid var(--card-border)" }}>
                  Target Unit
                </th>
                <th style={{ textAlign: "center", padding: "4px 6px", fontSize: 10 }}>Unit Dikerjakan</th>
                <th style={{ textAlign: "center", padding: "4px 6px", fontSize: 10 }}>Pencapaian</th>
              </tr>
            </thead>
            <tbody>
              {technicians.map((t) => (
                <tr key={t.id}>
                  <td style={{ whiteSpace: "nowrap", fontWeight: 600 }}>{techLabel(t)}</td>
                  {Array.from({ length: n }, (_, i) => i + 1).map((d) => {
                    const st = records[t.id]?.[d] ?? null;
                    const info = st ? ATTENDANCE_STATUS[st] : null;
                    const sunday = isSunday(month, d);
                    const cellKey = `${t.id}-${d}`;
                    return (
                      <td key={d} style={{ padding: 2, textAlign: "center" }}>
                        <select
                          className="att-select"
                          disabled={pendingCell === cellKey}
                          value={st ?? ""}
                          onChange={(e) =>
                            handleCellChange(t.id, d, e.target.value as AttendanceStatusCode | "")
                          }
                          title={info ? info.label : sunday ? "Minggu" : "Belum diisi"}
                          style={
                            info
                              ? {
                                  background: `color-mix(in srgb, ${info.color} 24%, transparent)`,
                                  color: info.color,
                                  borderColor: `color-mix(in srgb, ${info.color} 55%, transparent)`,
                                }
                              : undefined
                          }
                        >
                          <option value="">{sunday ? "" : "·"}</option>
                          {(Object.keys(ATTENDANCE_STATUS) as AttendanceStatusCode[]).map((code) => (
                            <option key={code} value={code}>
                              {ATTENDANCE_STATUS[code].short}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  })}
                  {(() => {
                    const s = summaries[t.id];
                    const hadir = s?.H || 0;
                    const unitTarget = unitTargetFromHadir(hadir);
                    const unitDone = unitsCompleted[t.id] || 0;
                    const unitPct = unitTarget ? Math.round((unitDone / unitTarget) * 100) : 0;
                    const pctColor =
                      unitPct >= 90 ? "var(--c-green)" : unitPct >= 75 ? "var(--warning)" : "var(--danger)";
                    return (
                      <>
                        <td
                          style={{
                            textAlign: "center",
                            fontWeight: 700,
                            borderLeft: "1px solid var(--card-border)",
                          }}
                        >
                          {unitTarget}
                        </td>
                        <td style={{ textAlign: "center", fontWeight: 700 }}>{unitDone}</td>
                        <td style={{ textAlign: "center", fontWeight: 800, color: pctColor }}>{unitPct}%</td>
                      </>
                    );
                  })()}
                </tr>
              ))}
              {technicians.length === 0 && (
                <tr>
                  <td colSpan={n + 4} style={{ color: "var(--text-muted)" }}>
                    Belum ada teknisi aktif.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 12, fontSize: 11.5, color: "var(--text-muted)" }}>
          {(Object.keys(ATTENDANCE_STATUS) as AttendanceStatusCode[]).map((code) => (
            <span key={code} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span
                style={{
                  display: "inline-block",
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  background: ATTENDANCE_STATUS[code].color,
                }}
              />
              {ATTENDANCE_STATUS[code].short} = {ATTENDANCE_STATUS[code].label.split(" / ")[0]}
            </span>
          ))}
        </div>
      </div>

      <div className="section-title">Rekap Performa per Teknisi (akhir bulan)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        {technicians.map((t) => {
          const s = summaries[t.id] ?? { H: 0, I: 0, S: 0, A: 0, L: 0, C: 0, target, pct: 0 };
          return (
            <div key={t.id} className="card" style={{ padding: 14 }}>
              <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: 13.5 }}>{techLabel(t)}</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, marginBottom: 10, textAlign: "center" }}>
                <div>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--text-muted)" }}>Hadir</p>
                  <p style={{ margin: 0, fontWeight: 800, color: "var(--c-green)" }}>{s.H}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--text-muted)" }}>Izin</p>
                  <p style={{ margin: 0, fontWeight: 800, color: "var(--c-purple)" }}>{s.I}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--text-muted)" }}>Sakit</p>
                  <p style={{ margin: 0, fontWeight: 800, color: "var(--c-blue)" }}>{s.S}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--text-muted)" }}>Alpha</p>
                  <p style={{ margin: 0, fontWeight: 800, color: "var(--danger)" }}>{s.A}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--text-muted)" }}>Libur</p>
                  <p style={{ margin: 0, fontWeight: 800, color: "var(--text-faint)" }}>{s.L}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 10.5, color: "var(--text-muted)" }}>Cuti</p>
                  <p style={{ margin: 0, fontWeight: 800, color: "var(--c-cyan)" }}>{s.C}</p>
                </div>
              </div>
              <div style={{ height: 6, borderRadius: 999, background: "var(--input-bg)", overflow: "hidden", marginBottom: 6 }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, s.pct)}%`,
                    background: s.pct >= 90 ? "var(--c-green)" : s.pct >= 75 ? "var(--warning)" : "var(--danger)",
                  }}
                />
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>
                Kehadiran: <b style={{ color: "var(--text)" }}>{s.pct}%</b> ({s.H}/{s.target} hari kerja)
              </p>
            </div>
          );
        })}
        {technicians.length === 0 && <p style={{ color: "var(--text-muted)" }}>Belum ada teknisi terdaftar.</p>}
      </div>
    </>
  );
}
