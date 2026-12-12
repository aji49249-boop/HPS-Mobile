"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "light" || current === "dark") setTheme(current);
  }, []);

  function apply(next: "dark" | "light") {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("hps-theme", next);
    } catch {}
  }

  if (compact) {
    return (
      <button
        onClick={() => apply(theme === "dark" ? "light" : "dark")}
        className="btn-secondary text-xs"
        title="Ganti tema"
      >
        {theme === "dark" ? "🌙 Gelap" : "☀️ Terang"}
      </button>
    );
  }

  return (
    <div className="card max-w-md">
      <p className="text-sm font-semibold mb-1">Tema & Tampilan</p>
      <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
        Pilih skema warna aplikasi. Pilihan ini tersimpan di perangkat Anda.
      </p>
      <div className="flex gap-3">
        <button
          onClick={() => apply("dark")}
          className="flex-1 rounded-xl border-2 p-3 text-left transition-colors"
          style={{
            borderColor: theme === "dark" ? "var(--accent)" : "var(--card-border)",
            background: "#0b1220",
          }}
        >
          <div className="w-full h-10 rounded-lg mb-2" style={{ background: "#121c2e", border: "1px solid #1f2b42" }}>
            <div className="w-10 h-full rounded-l-lg" style={{ background: "#19c37d" }} />
          </div>
          <p className="text-xs font-medium text-white">Gelap &middot; Hijau</p>
        </button>
        <button
          onClick={() => apply("light")}
          className="flex-1 rounded-xl border-2 p-3 text-left transition-colors"
          style={{
            borderColor: theme === "light" ? "var(--accent)" : "var(--card-border)",
            background: "#f4f5fb",
          }}
        >
          <div className="w-full h-10 rounded-lg mb-2" style={{ background: "#ffffff", border: "1px solid #e7e8f3" }}>
            <div className="w-10 h-full rounded-l-lg" style={{ background: "#5b4cf0" }} />
          </div>
          <p className="text-xs font-medium" style={{ color: "#1f2333" }}>
            Terang &middot; Ungu
          </p>
        </button>
      </div>
    </div>
  );
}
