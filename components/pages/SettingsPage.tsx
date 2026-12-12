import { auth } from "@/auth";
import AppShell from "@/components/AppShell";
import ThemeToggle from "@/components/ThemeToggle";

export default async function SettingsPage() {
  const session = await auth();
  const user = session!.user as any;

  return (
    <AppShell
      name={user.name}
      role={user.role}
      hpsNumber={user.hpsNumber}
      pageTitle="Pengaturan"
      pageSubtitle="Konfigurasi tampilan aplikasi"
    >
      <div className="space-y-6">
        <ThemeToggle />

        <div className="card max-w-md">
          <p className="text-sm font-semibold mb-1">Akun Saya</p>
          <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>
            Informasi akun yang sedang digunakan.
          </p>
          <div className="text-sm space-y-1">
            <p>
              <span style={{ color: "var(--text-muted)" }}>Nama: </span>
              {user.name}
            </p>
            <p>
              <span style={{ color: "var(--text-muted)" }}>Username: </span>
              {user.username}
            </p>
            <p>
              <span style={{ color: "var(--text-muted)" }}>Role: </span>
              {user.role}
              {user.hpsNumber ? ` ${user.hpsNumber}` : ""}
            </p>
          </div>
          <p className="text-xs mt-3" style={{ color: "var(--text-faint)" }}>
            Untuk mengganti password, hubungi Admin.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
