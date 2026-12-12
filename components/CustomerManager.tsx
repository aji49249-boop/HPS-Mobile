"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CustomerManager({ customers }: { customers: any[] }) {
  const router = useRouter();
  const [openCustomer, setOpenCustomer] = useState(false);
  const [openVehicleFor, setOpenVehicleFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function addCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        phone: fd.get("phone"),
        address: fd.get("address"),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal menambah customer.");
      return;
    }
    e.currentTarget.reset();
    setOpenCustomer(false);
    router.refresh();
  }

  async function addVehicle(e: React.FormEvent<HTMLFormElement>, customerId: string) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId,
        plateNumber: fd.get("plateNumber"),
        model: fd.get("model"),
        year: fd.get("year"),
        color: fd.get("color"),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal menambah kendaraan.");
      return;
    }
    e.currentTarget.reset();
    setOpenVehicleFor(null);
    router.refresh();
  }

  async function deleteCustomer(id: string) {
    if (!confirm("Hapus customer ini beserta semua kendaraannya?")) return;
    await fetch(`/api/customers/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function deleteVehicle(id: string) {
    if (!confirm("Hapus kendaraan ini?")) return;
    await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {!openCustomer ? (
        <button onClick={() => setOpenCustomer(true)} className="btn-primary text-sm">
          + Tambah Customer
        </button>
      ) : (
        <form onSubmit={addCustomer} className="card space-y-3">
          <p className="text-sm font-semibold">Tambah Customer</p>
          <div className="grid md:grid-cols-3 gap-3">
            <input name="name" required placeholder="Nama customer" className="input" />
            <input name="phone" placeholder="No. telepon" className="input" />
            <input name="address" placeholder="Alamat" className="input" />
          </div>
          {error && <p className="text-xs" style={{ color: "var(--danger)" }}>{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              Simpan
            </button>
            <button type="button" onClick={() => setOpenCustomer(false)} className="btn-secondary text-xs">
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {customers.map((c) => (
          <div key={c.id} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {c.phone ?? "-"} &middot; {c.address ?? "-"}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setOpenVehicleFor(openVehicleFor === c.id ? null : c.id)}
                  className="text-xs underline"
                  style={{ color: "var(--accent)" }}
                >
                  + Kendaraan
                </button>
                <button onClick={() => deleteCustomer(c.id)} className="text-xs underline" style={{ color: "var(--danger)" }}>
                  Hapus
                </button>
              </div>
            </div>

            {c.vehicles?.length > 0 && (
              <ul className="mt-2 text-xs space-y-1" style={{ color: "var(--text-muted)" }}>
                {c.vehicles.map((v: any) => (
                  <li key={v.id} className="flex items-center justify-between">
                    <span>
                      {v.model} &middot; {v.plateNumber} {v.year ? `(${v.year})` : ""}
                    </span>
                    <button onClick={() => deleteVehicle(v.id)} className="underline" style={{ color: "var(--danger)" }}>
                      hapus
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {openVehicleFor === c.id && (
              <form
                onSubmit={(e) => addVehicle(e, c.id)}
                className="mt-3 grid md:grid-cols-4 gap-2 border-t pt-3"
                style={{ borderColor: "var(--card-border)" }}
              >
                <input name="plateNumber" required placeholder="No. Polisi" className="input" />
                <input name="model" required placeholder="Model (mis. Avanza)" className="input" />
                <input name="year" placeholder="Tahun" className="input" />
                <input name="color" placeholder="Warna" className="input" />
                <div className="md:col-span-4 flex gap-2">
                  <button type="submit" disabled={loading} className="btn-primary text-xs">
                    Simpan Kendaraan
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
