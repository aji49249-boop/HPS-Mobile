"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function JasaManager({ jasaList }: { jasaList: any[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/jasa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: fd.get("name"), price: fd.get("price") }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal menambah jasa.");
      return;
    }
    e.currentTarget.reset();
    setOpen(false);
    router.refresh();
  }

  async function removeJasa(id: string) {
    if (!confirm("Nonaktifkan jasa ini? Jasa tidak akan muncul lagi di katalog Work Order.")) return;
    await fetch(`/api/jasa/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-primary text-sm">
          + Tambah Jasa
        </button>
      ) : (
        <form onSubmit={onSubmit} className="card space-y-3">
          <p className="text-sm font-semibold">Tambah Jasa</p>
          <div className="grid md:grid-cols-2 gap-3">
            <input name="name" required placeholder="Nama jasa (mis. Ganti Oli)" className="input" />
            <input name="price" type="number" required placeholder="Harga (Rp)" className="input" />
          </div>
          {error && <p className="text-xs" style={{ color: "var(--danger)" }}>{error}</p>}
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

      <div className="card overflow-x-auto">
        <table className="w-full text-sm data-table">
          <thead>
            <tr className="text-left">
              <th className="py-2 pr-3">Nama Jasa</th>
              <th className="py-2 pr-3">Harga</th>
              <th className="py-2 pr-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {jasaList.length === 0 && (
              <tr>
                <td colSpan={3} className="py-4 text-center" style={{ color: "var(--text-faint)" }}>
                  Belum ada jasa.
                </td>
              </tr>
            )}
            {jasaList.map((j) => (
              <tr key={j.id}>
                <td className="py-2 pr-3">{j.name}</td>
                <td className="py-2 pr-3">Rp {j.price.toLocaleString("id-ID")}</td>
                <td className="py-2 pr-3">
                  <button onClick={() => removeJasa(j.id)} className="text-xs underline" style={{ color: "var(--danger)" }}>
                    Nonaktifkan
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
