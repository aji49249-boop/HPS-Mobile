import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;
  const body = await req.json();
  const customer = await prisma.customer.update({ where: { id: params.id }, data: body });
  return NextResponse.json(customer);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;
  await prisma.customer.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
