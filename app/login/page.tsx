"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");

    const fd = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      username: fd.get("username"),
      password: fd.get("password"),
      redirect: false,
    });

    setPending(false);

    if (!res || res.error) {
      setError("Username atau password salah.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 app-content-bg relative overflow-hidden">
      <div className="login-bg-layer" style={{ position: "absolute", inset: 0, zIndex: 0 }} />
      <div className="w-full max-w-sm relative" style={{ zIndex: 1 }}>
        <div className="text-center mb-8">
          <div
            className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold mb-3"
            style={{ background: "var(--accent)", color: "var(--accent-text-on)" }}
          >
            HPS
          </div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--text)" }}>
            Home Premier Service
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Masuk untuk mengakses dashboard Anda
          </p>
        </div>

        <form onSubmit={onSubmit} className="card space-y-4">
          <div>
            <label className="label">Username</label>
            <input
              name="username"
              type="text"
              required
              autoComplete="username"
              className="input"
              placeholder="contoh: hps1 / kordinator / admin"
            />
          </div>
          <div>
            <label className="label">Password</label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p
              className="text-sm rounded-lg px-3 py-2"
              style={{ color: "var(--danger)", background: "var(--danger-soft)" }}
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={pending} className="btn-primary w-full justify-center">
            {pending ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="text-center text-xs mt-6" style={{ color: "var(--text-faint)" }}>
          Akun default tersedia setelah menjalankan seed database. Hubungi Admin
          jika lupa password.
        </p>
      </div>
    </div>
  );
}
