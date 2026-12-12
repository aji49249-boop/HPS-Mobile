export default function StatCard({
  label,
  value,
  icon,
  tone = "accent",
}: {
  label: string;
  value: string | number;
  icon?: string;
  tone?: "accent" | "warning" | "danger" | "neutral" | "c-blue" | "c-green" | "c-purple" | "c-cyan";
}) {
  return (
    <div className={`stat-card ${tone}`}>
      <div className="flex items-start justify-end mb-3">
        {icon && <div className="stat-ic">{icon}</div>}
      </div>
      <p className="text-xs font-semibold mb-1" style={{ color: "var(--text-muted)" }}>
        {label}
      </p>
      <p className="text-xl font-extrabold" style={{ color: "var(--text)" }}>
        {value}
      </p>
    </div>
  );
}
