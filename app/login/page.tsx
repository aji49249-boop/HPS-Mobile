"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Image from "next/image";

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
          <div className="mx-auto mb-4 rounded-xl px-4 py-3 inline-block" style={{ background: "#ffffff" }}>
            <Image src="/logo-hps-full.jpg" alt="HPS - Home Premier Service" width={1600} height={605} className="h-10 w-auto" priority />
          </div>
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
