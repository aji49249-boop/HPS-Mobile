import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import Tabs from "@/components/Tabs";
import SparepartManager from "@/components/SparepartManager";
import JasaManager from "@/components/JasaManager";

export default async function InventoryPage() {
  const session = await auth();
  const user = session!.user as any;

  const [spareparts, jasaList, hpsUsers] = await Promise.all([
    prisma.sparepart.findMany({
      orderBy: { name: "asc" },
      include: { stocks: { select: { qty: true, userId: true } } },
    }),
    prisma.jasa.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: { role: "HPS", active: true },
      orderBy: { hpsNumber: "asc" },
      select: { id: true, name: true, plate: true, hpsNumber: true },
    }),
  ]);

  return (
    <AppShell
      name={user.name}
      role="ADMIN"
      pageTitle="Sparepart & Jasa"
      pageSubtitle="Kelola katalog jasa dan stok sparepart bengkel"
    >
      <Tabs
        tabs={[
          { label: "Sparepart", content: <SparepartManager spareparts={spareparts} hpsUsers={hpsUsers} /> },
          { label: "Jasa", content: <JasaManager jasaList={jasaList} /> },
        ]}
      />
    </AppShell>
  );
}
