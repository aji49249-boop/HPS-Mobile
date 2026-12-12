import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();
  const role = (session?.user as any)?.role;

  if (!session) redirect("/login");
  if (role === "ADMIN") redirect("/dashboard/admin");
  if (role === "KORDINATOR") redirect("/dashboard/kordinator");
  if (role === "HPS") redirect("/dashboard/hps");
  redirect("/login");
}
