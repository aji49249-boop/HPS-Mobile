"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default function TaskItemsPanel({
  task,
  jasaList,
  sparepartList,
}: {
  task: any;
  jasaList: { id: string; name: string; price: number }[];
  sparepartList: { id: string; name: string; price: number }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [addOpen, setAddOpen] = useState<"jasa" | "sparepart" | null>(null);
  const [pickId, setPickId] = useState("");
  const [pickQty, setPickQty] = useState("1");

  const canModify = task.status === "SCHEDULED" || task.status === "IN_PROGRESS";

  async function removeItem(type: "jasa" | "sparepart", itemId: string) {
    if (!confirm("Hapus item ini dari tugas? Stok sparepart akan dikembalikan.")) return;
    setBusy(true);
    const res = await fetch(`/api/tasks/${task.id}/items?type=${type}&itemId=${itemId}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      alert(data.error || "Gagal menghapus item.");
      return;
    }
    if (data.note) {
      setToast(data.note);
      setTimeout(() => setToast(""), 4000);
    }
    router.refresh();
  }

  async function addItem() {
    if (!pickId) return;
    setBusy(true);
    const res = await fetch(`/api/tasks/${task.id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: addOpen, id: pickId, qty: Number(pickQty) || 1 }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      alert(data.error || "Gagal menambah item.");
      return;
    }
    setAddOpen(null);
    setPickId("");
    setPickQty("1");
    router.refresh();
  }

  const items = [
    ...task.jasaItems.map((i: any) => ({
      kind: "jasa" as const,
      id: i.id,
      name: i.jasa?.name ?? i.jasaKatalog?.nama ?? i.namaSnap ?? "Jasa",
      qty: i.qty,
      price: i.priceSnap,
    })),
    ...task.spareparts.map((i: any) => ({ kind: "sparepart" as const, id: i.id, name: i.sparepart.name, qty: i.qty, price: i.priceSnap })),
  ];

  if (items.length === 0 && !canModify) return null;

  return (
    <div className="mt-2 pt-2 border-t text-xs" style={{ borderColor: "var(--card-border)" }}>
      {toast && (
        <p className="mb-1" style={{ color: "var(--accent)" }}>
          {toast}
        </p>
      )}
      {items.length > 0 && (
        <div className="space-y-1 mb-2">
          {items.map((it) => (
            <div key={`${it.kind}-${it.id}`} className="flex items-center justify-between">
              <span>
                {it.name} x{it.qty} &middot; {formatRupiah(it.price * it.qty)}
                <span style={{ color: "var(--text-faint)" }}> ({it.kind === "jasa" ? "Jasa" : "Sparepart"})</span>
              </span>
              {canModify && (
                <button
                  disabled={busy}
                  onClick={() => removeItem(it.kind, it.id)}
                  style={{ color: "var(--danger)" }}
                >
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canModify && (
        <div className="flex gap-2">
          {addOpen === null ? (
            <>
              <button onClick={() => setAddOpen("jasa")} className="btn-secondary text-xs">
                + Jasa Tambahan
              </button>
              <button onClick={() => setAddOpen("sparepart")} className="btn-secondary text-xs">
                + Sparepart Tambahan
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <select value={pickId} onChange={(e) => setPickId(e.target.value)} className="input text-xs">
                <option value="">- Pilih {addOpen === "jasa" ? "jasa" : "sparepart"} -</option>
                {(addOpen === "jasa" ? jasaList : sparepartList).map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={pickQty}
                onChange={(e) => setPickQty(e.target.value)}
                className="input text-xs w-16"
              />
              <button disabled={busy || !pickId} onClick={addItem} className="btn-primary text-xs">
                Tambah
              </button>
              <button onClick={() => setAddOpen(null)} className="btn-secondary text-xs">
                Batal
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
