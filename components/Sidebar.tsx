"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string; icon: string };

const NAV: Record<string, NavItem[]> = {
  HPS: [
    { href: "/dashboard/hps", label: "Bookingan Saya", icon: "📊" },
    { href: "/dashboard/hps/stok-saya", label: "Stok Saya", icon: "📦" },
    { href: "/dashboard/hps/riwayat", label: "Riwayat", icon: "🕑" },
    { href: "/dashboard/settings", label: "Pengaturan", icon: "⚙️" },
  ],
  KORDINATOR: [
    { href: "/dashboard/kordinator", label: "Dashboard", icon: "📊" },
    { href: "/dashboard/kordinator/work-order", label: "Work Order", icon: "🔧" },
    { href: "/dashboard/kordinator/laporan", label: "Laporan & Approval", icon: "📋" },
    { href: "/dashboard/kordinator/pelanggan", label: "Pelanggan & Kendaraan", icon: "👥" },
    { href: "/dashboard/settings", label: "Pengaturan", icon: "⚙️" },
  ],
  ADMIN: [
    { href: "/dashboard/admin", label: "Dashboard", icon: "📊" },
    { href: "/dashboard/admin/work-order", label: "Work Order", icon: "🔧" },
    { href: "/dashboard/admin/laporan", label: "Laporan & Approval", icon: "📋" },
    { href: "/dashboard/admin/pelanggan", label: "Pelanggan & Kendaraan", icon: "👥" },
    { href: "/dashboard/admin/inventory", label: "Sparepart & Jasa", icon: "📦" },
    { href: "/dashboard/admin/users", label: "Kelola User", icon: "🔑" },
    { href: "/dashboard/settings", label: "Pengaturan", icon: "⚙️" },
  ],
};

export default function Sidebar({ role }: { role: "HPS" | "KORDINATOR" | "ADMIN" }) {
  const pathname = usePathname();
  const items = NAV[role] ?? [];

  return (
    <aside
      className="w-56 shrink-0 h-screen sticky top-0 flex flex-col px-3 pt-4 border-r"
      style={{ background: "var(--sidebar-bg)", borderColor: "var(--card-border)" }}
    >
      <div className="flex items-center gap-2 px-2 mb-6 rounded-lg py-2" style={{ background: "#ffffff" }}>
        <Image src="/logo-hps-full.jpg" alt="HPS - Home Premier Service" width={1600} height={605} className="w-full h-auto px-2" priority />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden min-h-0">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard/settings" &&
              item.href !== `/dashboard/${role.toLowerCase()}` &&
              pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm font-semibold transition-colors"
              style={
                active
                  ? { background: "var(--sidebar-active-bg)", color: "var(--sidebar-active-text)" }
                  : { color: "var(--sidebar-text)" }
              }
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto -mx-3 shrink-0 relative" style={{ height: 150 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/toyota-lockup.jpg"
          alt="Toyota - Let's Go Beyond"
          className="absolute inset-0 w-full h-full block"
          style={{ objectFit: "cover", objectPosition: "center bottom" }}
        />
      </div>
    </aside>
  );
}
