export default function StatCard({
  label,
  value,
  icon,
  tone = "accent",
}: {
  label: string;
  value: string | number;
  icon?: string;
  tone?: "accent" | "warning" | "danger" | "neutral";
}) {
  const toneColor =
    tone === "warning"
      ? "var(--warning)"
      : tone === "danger"
      ? "var(--danger)"
      : tone === "neutral"
      ? "var(--text-muted)"
      : "var(--accent)";
  const toneSoft =
    tone === "warning"
      ? "var(--warning-soft)"
      : tone === "danger"
      ? "var(--danger-soft)"
      : tone === "neutral"
      ? "var(--input-bg)"
      : "var(--accent-soft)";

  return (
    <div className="stat-card">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          {label}
        </p>
        {icon && (
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
            style={{ background: toneSoft, color: toneColor }}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="text-2xl font-bold" style={{ color: "var(--text)" }}>
        {value}
      </p>
    </div>
  );
}
