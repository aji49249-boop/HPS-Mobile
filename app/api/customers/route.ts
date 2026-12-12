import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

export async function GET() {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const customers = await prisma.customer.findMany({
    include: { vehicles: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { name, phone, address } = body;
  if (!name) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });

  const customer = await prisma.customer.create({ data: { name, phone, address } });
  return NextResponse.json(customer, { status: 201 });
}
