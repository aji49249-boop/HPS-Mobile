import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";

const LOW_STOCK = 3;

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default async function StokSayaPage() {
  const session = await auth();
  const user = session!.user as any;

  const stocks = await prisma.sparepartStock.findMany({
    where: { userId: user.id },
    include: { sparepart: true },
    orderBy: { sparepart: { name: "asc" } },
  });

  const lowStockCount = stocks.filter((s) => s.qty < LOW_STOCK).length;

  return (
    <AppShell
      name={user.name}
      role="HPS"
      hpsNumber={user.hpsNumber}
      pageTitle="Stok Saya"
      pageSubtitle="Sparepart yang Anda bawa sendiri, dipisah dari teknisi lain"
    >
      {lowStockCount > 0 && (
        <div
          className="rounded-lg px-4 py-2.5 text-xs mb-4"
          style={{ background: "var(--danger-bg, #fee2e2)", color: "var(--danger)" }}
        >
          ⚠️ {lowStockCount} sparepart stok Anda sudah menipis (di bawah {LOW_STOCK}).
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm data-table">
          <thead>
            <tr className="text-left">
              <th className="py-2 pr-3">Kode</th>
              <th className="py-2 pr-3">Nama</th>
              <th className="py-2 pr-3">Harga</th>
              <th className="py-2 pr-3">Stok Saya</th>
            </tr>
          </thead>
          <tbody>
            {stocks.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center" style={{ color: "var(--text-faint)" }}>
                  Belum ada data stok.
                </td>
              </tr>
            )}
            {stocks.map((s) => (
              <tr key={s.id}>
                <td className="py-2 pr-3">{s.sparepart.code ?? "-"}</td>
                <td className="py-2 pr-3">{s.sparepart.name}</td>
                <td className="py-2 pr-3">{formatRupiah(s.sparepart.price)}</td>
                <td className="py-2 pr-3">
                  <span style={{ color: s.qty < LOW_STOCK ? "var(--danger)" : "var(--text)" }}>
                    {s.qty}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
