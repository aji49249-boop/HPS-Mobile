import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/apiAuth";

// GET: cari di katalog jasa resmi Toyota (Flat Rate). Datanya ribuan baris jadi
// dicari lewat API (bukan di-load semua) — minimal 2 huruf biar hasilnya relevan.
export async function GET(req: NextRequest) {
  const { error } = await requireUser();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json([]);
  }

  const items = await prisma.jasaKatalog.findMany({
    where: {
      active: true,
      OR: [
        { nama: { contains: q, mode: "insensitive" } },
        { kategori: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: [{ kategori: "asc" }, { nama: "asc" }],
    take: 50,
  });
  return NextResponse.json(items);
}
