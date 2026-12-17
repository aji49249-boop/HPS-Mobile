"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function CancelTaskButton({ taskId, title }: { taskId: string; title: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleCancel() {
    const ok = window.confirm(`Batalkan tugas "${title}"? Tindakan ini tidak bisa diurungkan.`);
    if (!ok) return;

    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch(`/api/tasks/${taskId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "CANCELLED" }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Gagal membatalkan tugas");
        }
        router.refresh();
      } catch (e: any) {
        setError(e.message || "Gagal membatalkan tugas");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleCancel}
        disabled={isPending}
        className="rounded-md px-2 py-1 text-xs font-semibold bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50"
      >
        {isPending ? "Membatalkan..." : "Cancel"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
