import { JobsChartDay } from "@/lib/jobsChart";

type Technician = { id: string; name: string; plate: string | null };

// Palet premium: merah khas Toyota, emas, dan navy-platinum — tiap bar pakai gradien + bayangan halus,
// sama persis dengan konsep yang sudah disetujui di demo.
const GRADS = [
  { id: "jobsBarGradRed", from: "#ff4d3d", to: "#8f0600" },
  { id: "jobsBarGradGold", from: "#ffe28a", to: "#b8860b" },
  { id: "jobsBarGradNavy", from: "#7fb3ff", to: "#15306b" },
];
const LEGEND_COLORS = ["#ff4d3d", "#e8b923", "#5a93f0"];

export default function JobsBarChart({
  technicians,
  days,
  countsByTechDay,
}: {
  technicians: Technician[];
  days: JobsChartDay[];
  countsByTechDay: Record<string, number[]>;
}) {
  function techLabel(t: Technician) {
    return t.plate ? `${t.name} · ${t.plate}` : t.name;
  }

  const maxVal = Math.max(
    1,
    ...technicians.flatMap((t) => countsByTechDay[t.id] || [0, 0, 0, 0, 0, 0, 0])
  );

  const chartW = 640,
    chartH = 190,
    padL = 26,
    padB = 26,
    padT = 12;
  const plotW = chartW - padL - 10,
    plotH = chartH - padT - padB;
  const groupW = plotW / days.length;
  const barGap = 4;
  const barW = Math.max(6, (groupW - barGap * (technicians.length + 1)) / Math.max(1, technicians.length));

  const bars: JSX.Element[] = [];
  const labels: JSX.Element[] = [];

  days.forEach((day, di) => {
    const groupX = padL + di * groupW;
    technicians.forEach((t, ti) => {
      const val = (countsByTechDay[t.id] || [])[di] || 0;
      const h = (val / maxVal) * plotH;
      const x = groupX + barGap + ti * (barW + barGap);
      const y = padT + (plotH - h);
      const g = GRADS[ti % GRADS.length];
      bars.push(
        <rect
          key={`${t.id}-${di}`}
          x={x}
          y={y}
          width={barW}
          height={h}
          rx={4}
          fill={`url(#${g.id})`}
          filter="url(#jobsBarShadow)"
          stroke="rgba(255,255,255,.18)"
          strokeWidth={0.6}
        >
          <title>
            {techLabel(t)}: {val} pekerjaan
          </title>
        </rect>
      );
      if (val > 0) {
        bars.push(
          <text
            key={`${t.id}-${di}-lbl`}
            x={x + barW / 2}
            y={y - 4}
            textAnchor="middle"
            fontSize={9}
            fontWeight={700}
            fill="var(--text-muted)"
          >
            {val}
          </text>
        );
      }
    });
    labels.push(
      <text
        key={day.key}
        x={groupX + groupW / 2}
        y={chartH - 8}
        textAnchor="middle"
        fontSize={10}
        fill="var(--text-muted)"
      >
        {day.label}
      </text>
    );
  });

  const grid: JSX.Element[] = [];
  for (let g = 0; g <= 4; g++) {
    const y = padT + plotH - (g / 4) * plotH;
    grid.push(
      <line
        key={`grid-${g}`}
        x1={padL}
        y1={y}
        x2={chartW - 10}
        y2={y}
        stroke="var(--card-border)"
        strokeWidth={1}
      />
    );
    grid.push(
      <text key={`gridlbl-${g}`} x={padL - 6} y={y + 3} textAnchor="end" fontSize={9} fill="var(--text-faint)">
        {Math.round((g / 4) * maxVal)}
      </text>
    );
  }

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <p className="section-title" style={{ margin: "0 0 2px" }}>
        Jumlah Pekerjaan per Petugas — 7 Hari Terakhir
      </p>
      <p className="text-xs" style={{ color: "var(--text-muted)", margin: "0 0 12px" }}>
        Dipakai untuk melihat retensi / beban kerja tiap petugas setiap harinya.
      </p>
      <div style={{ overflowX: "auto" }}>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: "100%", maxWidth: 720, height: chartH }}>
          <defs>
            {GRADS.map((g) => (
              <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={g.from} />
                <stop offset="100%" stopColor={g.to} />
              </linearGradient>
            ))}
            <filter id="jobsBarShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#000" floodOpacity="0.35" />
            </filter>
          </defs>
          {grid}
          {bars}
          {labels}
        </svg>
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
        {technicians.map((t, ti) => (
          <span
            key={t.id}
            style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)" }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: LEGEND_COLORS[ti % LEGEND_COLORS.length],
                display: "inline-block",
              }}
            />
            {techLabel(t)}
          </span>
        ))}
        {technicians.length === 0 && (
          <span style={{ fontSize: 12, color: "var(--text-faint)" }}>Belum ada teknisi aktif.</span>
        )}
      </div>
    </div>
  );
}
