"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type HpsUser = { id: string; name: string; plate: string | null; hpsNumber: number | null };

const LOW_STOCK = 3;

function hpsLabel(u: HpsUser) {
  return u.plate ? `${u.name} · ${u.plate}` : u.name;
}

export default function SparepartManager({
  spareparts,
  hpsUsers,
}: {
  spareparts: any[];
  hpsUsers: HpsUser[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/spareparts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        code: fd.get("code"),
        initialStock: fd.get("stock"),
        price: fd.get("price"),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal menambah sparepart.");
      return;
    }
    e.currentTarget.reset();
    setOpen(false);
    router.refresh();
  }

  async function updateStock(sparepartId: string, userId: string, qty: number) {
    await fetch(`/api/spareparts/${sparepartId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockByUserId: { [userId]: qty } }),
    });
    router.refresh();
  }

  async function removeSparepart(id: string) {
    if (!confirm("Hapus sparepart ini?")) return;
    await fetch(`/api/spareparts/${id}`, { method: "DELETE" });
    router.refresh();
  }

  function stockFor(s: any, userId: string) {
    const row = (s.stocks || []).find((st: any) => st.userId === userId);
    return row ? row.qty : 0;
  }

  return (
    <div className="space-y-3">
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-primary text-sm">
          + Tambah Sparepart
        </button>
      ) : (
        <form onSubmit={onSubmit} className="card space-y-3">
          <p className="text-sm font-semibold">Tambah Sparepart</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Stok dipisah per teknisi aktif (saat ini {hpsUsers.length} orang) — masing-masing bawa stok
            sendiri, bukan satu gudang bersama. Stok awal akan diisi sama untuk semuanya, bisa Anda
            sesuaikan lagi nanti per teknisi di tabel bawah.
          </p>
          <div className="grid md:grid-cols-4 gap-3">
            <input name="name" required placeholder="Nama sparepart" className="input" />
            <input name="code" placeholder="Kode" className="input" />
            <input name="stock" type="number" placeholder="Stok awal (semua teknisi)" className="input" />
            <input name="price" type="number" placeholder="Harga (Rp)" className="input" />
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
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs border-b" style={{ color: "var(--text-muted)", borderColor: "var(--card-border)" }}>
              <th className="py-2 pr-3">Nama</th>
              <th className="py-2 pr-3">Kode</th>
              {hpsUsers.map((u) => (
                <th key={u.id} className="py-2 pr-3">Stok {hpsLabel(u)}</th>
              ))}
              <th className="py-2 pr-3">Harga</th>
              <th className="py-2 pr-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {spareparts.map((s) => (
              <tr key={s.id} className="border-b" style={{ borderColor: "var(--card-border)" }}>
                <td className="py-2 pr-3">{s.name}</td>
                <td className="py-2 pr-3">{s.code ?? "-"}</td>
                {hpsUsers.map((u) => {
                  const qty = stockFor(s, u.id);
                  return (
                    <td key={u.id} className="py-2 pr-3">
                      <input
                        type="number"
                        defaultValue={qty}
                        onBlur={(e) => updateStock(s.id, u.id, Number(e.target.value))}
                        className="w-16 rounded px-2 py-1 text-xs"
                        style={{
                          border: "1px solid var(--input-border)",
                          background: "var(--input-bg)",
                          color: qty < LOW_STOCK ? "var(--danger)" : "var(--text)",
                        }}
                      />
                    </td>
                  );
                })}
                <td className="py-2 pr-3">Rp {s.price.toLocaleString("id-ID")}</td>
                <td className="py-2 pr-3">
                  <button onClick={() => removeSparepart(s.id)} className="text-xs underline" style={{ color: "var(--danger)" }}>
                    Hapus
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
