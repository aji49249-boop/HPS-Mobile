import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";

export async function GET() {
  const { error } = await requireRole(["ADMIN", "KORDINATOR", "HPS"]);
  if (error) return error;

  const spareparts = await prisma.sparepart.findMany({
    orderBy: { name: "asc" },
    include: {
      stocks: {
        select: { qty: true, userId: true, user: { select: { hpsNumber: true, name: true, plate: true } } },
      },
    },
  });
  return NextResponse.json(spareparts);
}

export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { name, code, price, models, initialStock } = body;
  if (!name) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });

  try {
    const activeHps = await prisma.user.findMany({
      where: { role: "HPS", active: true },
      select: { id: true },
    });
    const sparepart = await prisma.sparepart.create({
      data: {
        name,
        code: code || null,
        price: Number(price) || 0,
        models: Array.isArray(models) ? models : [],
        stocks: {
          create: activeHps.map((u) => ({ userId: u.id, qty: Number(initialStock) || 0 })),
        },
      },
      include: { stocks: true },
    });
    return NextResponse.json(sparepart, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Kode sparepart sudah ada" }, { status: 400 });
    }
    throw e;
  }
}
