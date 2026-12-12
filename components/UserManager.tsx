"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const roleLabel: Record<string, string> = {
  ADMIN: "Admin",
  KORDINATOR: "Kordinator",
  HPS: "Teknisi HPS",
};

function hpsLabel(u: any) {
  if (u.role !== "HPS") return roleLabel[u.role];
  return u.plate ? `${u.name} · ${u.plate}` : u.name;
}

export default function UserManager({ users }: { users: any[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("HPS");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fields, setFields] = useState({ username: "", password: "", name: "", plate: "", hpsNumber: "1" });

  function startEdit(u: any) {
    setEditingId(u.id);
    setRole(u.role);
    setFields({
      username: u.username,
      password: "",
      name: u.name,
      plate: u.plate || "",
      hpsNumber: String(u.hpsNumber || 1),
    });
    setOpen(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function startCreate() {
    setEditingId(null);
    setRole("HPS");
    setFields({ username: "", password: "", name: "", plate: "", hpsNumber: "1" });
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const payload: any = {
      username: fd.get("username"),
      name: fd.get("name"),
      role: fd.get("role"),
      hpsNumber: fd.get("hpsNumber"),
      plate: fd.get("plate") || null,
    };
    const password = fd.get("password");
    if (password) payload.password = password;

    const res = await fetch(editingId ? `/api/users/${editingId}` : "/api/users", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal menyimpan user.");
      return;
    }
    setOpen(false);
    setEditingId(null);
    router.refresh();
  }

  async function toggleActive(id: string, active: boolean) {
    await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    router.refresh();
  }

  async function resetPassword(id: string) {
    const pw = prompt("Masukkan password baru untuk user ini:");
    if (!pw) return;
    await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    router.refresh();
  }

  async function removeUser(id: string) {
    if (!confirm("Hapus user ini? Tindakan tidak bisa dibatalkan.")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-3" ref={formRef}>
      {!open ? (
        <button onClick={startCreate} className="btn-primary text-sm">
          + Tambah User
        </button>
      ) : (
        <form onSubmit={onSubmit} className="card space-y-3">
          <p className="text-sm font-semibold">{editingId ? `✏️ Ubah ${fields.name || "User"}` : "Tambah User Baru"}</p>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block label">Username</label>
              <input
                name="username"
                required
                className="input"
                value={fields.username}
                onChange={(e) => setFields((f) => ({ ...f, username: e.target.value }))}
              />
            </div>
            <div>
              <label className="block label">Password {editingId && "(kosongkan jika tidak diubah)"}</label>
              <input
                name="password"
                type="password"
                required={!editingId}
                className="input"
                value={fields.password}
                onChange={(e) => setFields((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            <div>
              <label className="block label">Nama Lengkap</label>
              <input
                name="name"
                required
                className="input"
                value={fields.name}
                onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block label">Role</label>
              <select name="role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="HPS">Teknisi HPS</option>
                <option value="KORDINATOR">Kordinator</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            {role === "HPS" && (
              <>
                <div>
                  <label className="block label">Nomor HPS</label>
                  <input
                    name="hpsNumber"
                    type="number"
                    min={1}
                    className="input"
                    value={fields.hpsNumber}
                    onChange={(e) => setFields((f) => ({ ...f, hpsNumber: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block label">Plat Nomor Kendaraan</label>
                  <input
                    name="plate"
                    placeholder="cth. BK 8624 GO"
                    className="input"
                    value={fields.plate}
                    onChange={(e) => setFields((f) => ({ ...f, plate: e.target.value }))}
                  />
                </div>
              </>
            )}
          </div>
          {error && <p className="text-xs" style={{ color: "var(--danger)" }}>{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              {loading ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setEditingId(null);
              }}
              className="btn-secondary text-xs"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs border-b" style={{ color: "var(--text-muted)", borderColor: "var(--card-border)" }}>
              <th className="py-2 pr-3">Nama / Plat</th>
              <th className="py-2 pr-3">Username</th>
              <th className="py-2 pr-3">Role</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b" style={{ borderColor: "var(--card-border)" }}>
                <td className="py-2 pr-3">{hpsLabel(u)}</td>
                <td className="py-2 pr-3">{u.username}</td>
                <td className="py-2 pr-3">
                  {roleLabel[u.role]}
                  {u.hpsNumber ? ` ${u.hpsNumber}` : ""}
                </td>
                <td className="py-2 pr-3">
                  <span className={`badge ${u.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {u.active ? "Aktif" : "Nonaktif"}
                  </span>
                </td>
                <td className="py-2 pr-3 space-x-2 whitespace-nowrap">
                  <button onClick={() => startEdit(u)} className="text-xs underline" style={{ color: "var(--accent)" }}>
                    Ubah
                  </button>
                  <button onClick={() => resetPassword(u.id)} className="text-xs underline" style={{ color: "var(--accent)" }}>
                    Reset Password
                  </button>
                  <button onClick={() => toggleActive(u.id, u.active)} className="text-xs underline" style={{ color: "var(--warning)" }}>
                    {u.active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button onClick={() => removeUser(u.id)} className="text-xs underline" style={{ color: "var(--danger)" }}>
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
