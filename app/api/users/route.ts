import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import bcrypt from "bcryptjs";

// GET: list user. Kordinator boleh lihat (read-only di UI), Admin kelola penuh.
export async function GET() {
  const { error } = await requireRole(["ADMIN", "KORDINATOR"]);
  if (error) return error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      hpsNumber: true,
      plate: true,
      active: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { hpsNumber: "asc" }],
  });
  return NextResponse.json(users);
}

// POST: hanya Admin bisa membuat user baru
export async function POST(req: NextRequest) {
  const { error } = await requireRole(["ADMIN"]);
  if (error) return error;

  const body = await req.json();
  const { username, password, name, role, hpsNumber, plate } = body;

  if (!username || !password || !name || !role) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }
  if (!["ADMIN", "KORDINATOR", "HPS"].includes(role)) {
    return NextResponse.json({ error: "Role tidak valid" }, { status: 400 });
  }

  const hashed = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        username,
        password: hashed,
        name,
        role,
        hpsNumber: role === "HPS" ? Number(hpsNumber) : null,
        plate: role === "HPS" ? plate || null : null,
      },
    });
    if (role === "HPS") {
      // Teknisi baru mulai dengan stok 0 untuk setiap sparepart yang sudah ada.
      const allParts = await prisma.sparepart.findMany({ select: { id: true } });
      if (allParts.length) {
        await prisma.sparepartStock.createMany({
          data: allParts.map((p) => ({ sparepartId: p.id, userId: user.id, qty: 0 })),
          skipDuplicates: true,
        });
      }
    }

    return NextResponse.json(
      { id: user.id, username: user.username, name: user.name, role: user.role },
      { status: 201 }
    );
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Username sudah digunakan" }, { status: 400 });
    }
    throw e;
  }
}
