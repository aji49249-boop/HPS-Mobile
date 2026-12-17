"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function TaskLocationEditor({
  taskId,
  locationUrl,
}: {
  taskId: string;
  locationUrl: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(locationUrl || "");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/tasks/${taskId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locationUrl: value.trim() || null }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Gagal menyimpan lokasi");
        }
        setEditing(false);
        router.refresh();
      } catch (e: any) {
        setError(e.message || "Gagal menyimpan lokasi");
      }
    });
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-1" style={{ minWidth: 180 }}>
        <input
          autoFocus
          className="input text-xs"
          placeholder="Link Google Maps"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="flex gap-1">
          <button
            type="button"
            onClick={save}
            disabled={isPending}
            className="rounded-md px-2 py-1 text-xs font-semibold bg-emerald-100 text-emerald-700 hover:bg-emerald-200 disabled:opacity-50"
          >
            {isPending ? "..." : "Simpan"}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setValue(locationUrl || "");
              setError(null);
            }}
            className="rounded-md px-2 py-1 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            Batal
          </button>
        </div>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {locationUrl ? (
        <a
          href={locationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold"
          style={{ color: "var(--c-blue)" }}
        >
          📍 Buka Peta
        </a>
      ) : (
        <span className="text-xs" style={{ color: "var(--text-faint)" }}>
          Belum ada
        </span>
      )}
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-xs underline"
        style={{ color: "var(--text-muted)" }}
      >
        {locationUrl ? "Ubah" : "+ Set Lokasi"}
      </button>
    </div>
  );
}
