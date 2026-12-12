import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import bcrypt from "bcryptjs";

// PATCH: Admin bisa edit user (termasuk reset password, nonaktifkan)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const data: any = {};
  if (body.name) data.name = body.name;
  if (body.username) data.username = body.username;
  if (body.active !== undefined) data.active = body.active;
  if (body.hpsNumber !== undefined) data.hpsNumber = body.hpsNumber ? Number(body.hpsNumber) : null;
  if (body.plate !== undefined) data.plate = body.plate || null;
  if (body.password) data.password = await bcrypt.hash(body.password, 10);

  const user = await prisma.user.update({ where: { id: params.id }, data });
  return NextResponse.json({ id: user.id, username: user.username, active: user.active });
}

// DELETE: Admin hapus user
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  await prisma.user.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
