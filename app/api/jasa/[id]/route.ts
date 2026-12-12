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
  const data: any = { ...body };
  if (data.price !== undefined) data.price = Number(data.price);
  const jasa = await prisma.jasa.update({ where: { id: params.id }, data });
  return NextResponse.json(jasa);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;
  // Soft delete agar histori Work Order lama tidak rusak
  await prisma.jasa.update({ where: { id: params.id }, data: { active: false } });
  return NextResponse.json({ ok: true });
}
