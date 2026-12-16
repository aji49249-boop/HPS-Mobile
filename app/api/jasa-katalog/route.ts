import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/apiAuth";

// GET: cari di katalog jasa resmi Toyota (Flat Rate). Datanya ribuan baris jadi
// dicari lewat API (bukan di-load semua). Bisa filter by kategori (Group Counter
// Description) dan/atau cari teks nama jasa (Operation Description), mirip sistem
// pencarian jasa Toyota. Kalau tidak ada filter/teks sama sekali, kembalikan kosong
// biar tidak nge-load semua baris.
export async function GET(req: NextRequest) {
  const { error } = await requireUser();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const kategori = (searchParams.get("kategori") || "").trim();

  if (q.length < 2 && !kategori) {
    return NextResponse.json([]);
  }

  const where: any = { active: true };
  if (kategori) where.kategori = kategori;
  if (q.length >= 2) where.nama = { contains: q, mode: "insensitive" };

  const items = await prisma.jasaKatalog.findMany({
    where,
    orderBy: [{ kategori: "asc" }, { nama: "asc" }],
    take: 100,
  });
  return NextResponse.json(items);
}
