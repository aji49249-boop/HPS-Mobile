export default function CustomerReadOnlyList({ customers }: { customers: any[] }) {
  return (
    <div className="space-y-3">
      {customers.length === 0 && (
        <p className="text-sm" style={{ color: "var(--text-faint)" }}>
          Belum ada data pelanggan.
        </p>
      )}
      {customers.map((c) => (
        <div key={c.id} className="card">
          <p className="text-sm font-semibold">{c.name}</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {c.phone ?? "-"} &middot; {c.address ?? "-"}
          </p>
          {c.vehicles?.length > 0 && (
            <ul className="mt-2 text-xs space-y-1" style={{ color: "var(--text-muted)" }}>
              {c.vehicles.map((v: any) => (
                <li key={v.id}>
                  {v.model} &middot; {v.plateNumber} {v.year ? `(${v.year})` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
