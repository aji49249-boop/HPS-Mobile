import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, requireRole } from "@/lib/apiAuth";

// GET: semua role yang login boleh lihat katalog jasa (dipakai saat buat Work Order)
export async function GET() {
  const { error } = await requireUser();
  if (error) return error;

  const jasa = await prisma.jasa.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(jasa);
}

export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { name, price } = body;
  if (!name) return NextResponse.json({ error: "Nama jasa wajib diisi" }, { status: 400 });

  const jasa = await prisma.jasa.create({
    data: { name, price: Number(price) || 0 },
  });
  return NextResponse.json(jasa, { status: 201 });
}
