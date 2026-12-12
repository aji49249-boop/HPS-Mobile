import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import CustomerManager from "@/components/CustomerManager";
import CustomerReadOnlyList from "@/components/CustomerReadOnlyList";

export default async function PelangganPage({
  role,
  editable,
}: {
  role: "KORDINATOR" | "ADMIN";
  editable: boolean;
}) {
  const session = await auth();
  const user = session!.user as any;

  const customers = await prisma.customer.findMany({
    include: { vehicles: true },
    orderBy: { name: "asc" },
  });

  return (
    <AppShell
      name={user.name}
      role={role}
      pageTitle="Pelanggan & Kendaraan"
      pageSubtitle={
        editable
          ? "Kelola data pelanggan dan riwayat kendaraan"
          : "Data pelanggan dan kendaraan (hanya lihat)"
      }
    >
      {editable ? (
        <CustomerManager customers={customers} />
      ) : (
        <CustomerReadOnlyList customers={customers} />
      )}
    </AppShell>
  );
}
