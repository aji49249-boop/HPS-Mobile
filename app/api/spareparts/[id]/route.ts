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
  const data: any = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.code !== undefined) data.code = body.code || null;
  if (body.price !== undefined) data.price = Number(body.price);
  if (body.models !== undefined) data.models = Array.isArray(body.models) ? body.models : [];

  if (Object.keys(data).length) {
    await prisma.sparepart.update({ where: { id: params.id }, data });
  }

  // stockByUserId: { [userId]: qty } - set stok satu atau beberapa teknisi sekaligus
  if (body.stockByUserId && typeof body.stockByUserId === "object") {
    for (const [userId, qty] of Object.entries(body.stockByUserId)) {
      await prisma.sparepartStock.upsert({
        where: { sparepartId_userId: { sparepartId: params.id, userId } },
        update: { qty: Number(qty) || 0 },
        create: { sparepartId: params.id, userId, qty: Number(qty) || 0 },
      });
    }
  }

  const sparepart = await prisma.sparepart.findUnique({
    where: { id: params.id },
    include: { stocks: { select: { qty: true, userId: true, user: { select: { hpsNumber: true, name: true, plate: true } } } } },
  });
  return NextResponse.json(sparepart);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;
  await prisma.sparepart.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
