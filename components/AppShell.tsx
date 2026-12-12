import { signOut } from "@/auth";
import Sidebar from "@/components/Sidebar";
import ThemeToggle from "@/components/ThemeToggle";

const roleLabel: Record<string, string> = {
  ADMIN: "Administrator",
  KORDINATOR: "Kordinator",
  HPS: "Teknisi HPS",
};

export default function AppShell({
  name,
  role,
  hpsNumber,
  pageTitle,
  pageSubtitle,
  headerAction,
  children,
}: {
  name: string;
  role: "HPS" | "KORDINATOR" | "ADMIN";
  hpsNumber?: number | null;
  pageTitle: string;
  pageSubtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen flex app-content-bg">
      <Sidebar role={role} />
      <div className="flex-1 min-w-0 relative">
        <div className="main-bg-layer" />
        <header
          className="flex items-center justify-between px-6 py-3 border-b relative app-content-stack"
          style={{ borderColor: "var(--card-border)", background: "color-mix(in srgb, var(--sidebar-bg) 70%, transparent)" }}
        >
          <div>
            <p className="text-xs" style={{ color: "var(--text-faint)" }}>
              {today}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <div className="text-right">
              <p className="text-xs font-semibold" style={{ color: "var(--text)" }}>
                {name}
              </p>
              <p className="text-[10px]" style={{ color: "var(--text-faint)" }}>
                {roleLabel[role] ?? role}
                {hpsNumber ? ` ${hpsNumber}` : ""}
              </p>
            </div>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button type="submit" className="btn-secondary text-xs">
                Keluar
              </button>
            </form>
          </div>
        </header>

        <main className="px-6 py-6 max-w-7xl relative app-content-stack">
          <div className="flex items-start justify-between mb-5 gap-3 flex-wrap">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--text)" }}>
                {pageTitle}
              </h1>
              {pageSubtitle && (
                <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {pageSubtitle}
                </p>
              )}
            </div>
            {headerAction}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
