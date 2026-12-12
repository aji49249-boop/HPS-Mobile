import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import UserManager from "@/components/UserManager";

export default async function UsersPage() {
  const session = await auth();
  const user = session!.user as any;

  const allUsers = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { hpsNumber: "asc" }],
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      hpsNumber: true,
      plate: true,
      active: true,
      createdAt: true,
      // password sengaja tidak di-select agar tidak terkirim ke client
    },
  });

  return (
    <AppShell
      name={user.name}
      role="ADMIN"
      pageTitle="Kelola User"
      pageSubtitle="Tambah, nonaktifkan, atau reset password akun"
    >
      <UserManager users={allUsers} />
    </AppShell>
  );
}
