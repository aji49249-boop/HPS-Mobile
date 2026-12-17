import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { classifyKelas } from "../lib/kelas";

const prisma = new PrismaClient();

type JasaKatalogSeed = {
  kategori: string;
  nama: string;
  flatRate: number;
  difficultyFactor: number;
  luxuryFactorCode: number;
  hargaLangsung?: number | null;
};

function loadJasaKatalogSeed(): JasaKatalogSeed[] {
  const file = path.join(__dirname, "jasa-katalog-seed.json");
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, "utf-8"));
}

// Data stok asli, diambil dari laporan stock per plat nomor (THS Adam Malik),
// dipetakan ke slot HPS: HPS1 = BK 8624 GO, HPS2 = BK 8584 GT, HPS3 = BK 8625 GO.
const SPAREPART_SEED: { code: string; name: string; price: number; stockByHps: Record<number, number> }[] = [
  { code: "00000-MAIRB-SH", name: "AIR BERSIH", price: 3000, stockByHps: {1: 5, 2: 5, 3: 5} },
  { code: "00000-MBRAKE-CLN", name: "BRAKE CLEANER", price: 80000, stockByHps: {1: 3, 2: 3, 3: 3} },
  { code: "00000-MENGN-FL", name: "ENGINE FLUSH", price: 85000, stockByHps: {1: 4, 2: 4, 3: 5} },
  { code: "04465-YZZR8", name: "PAD KIT DISCBRAKE FR", price: 304000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "08808-80060", name: "WIPER FLUID 1 LTR", price: 33000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "08823-80011", name: "BRAKE FLUID", price: 56000, stockByHps: {1: 4, 2: 4, 3: 4} },
  { code: "08880-80199", name: "TMO 15W-40 CI-4 1LTR", price: 137000, stockByHps: {1: 16, 2: 16, 3: 16} },
  { code: "08880-84044", name: "TMO 5W-30 A5/B5 CF 1L", price: 184000, stockByHps: {1: 8, 2: 8, 3: 8} },
  { code: "08880-85476", name: "TMO5W-30 GF5 NEWF 1L", price: 145000, stockByHps: {1: 8, 2: 8, 3: 8} },
  { code: "08880-85986", name: "TMO 10W-30 SN 1L", price: 125000, stockByHps: {1: 16, 2: 16, 3: 16} },
  { code: "08889-80290", name: "LONG LIFE COOLANT 1LITER", price: 42000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "15601-BZ030", name: "ELEMENT SA OIL FILTER", price: 30000, stockByHps: {1: 3, 2: 3, 3: 3} },
  { code: "15601-YZZT1", name: "ELEMENT, OIL FILTER", price: 32000, stockByHps: {1: 3, 2: 3, 3: 3} },
  { code: "17801-0L050", name: "ELEMENT SA AIR FILTER", price: 286000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "23390-0L070-82", name: "ELEMENT ASSY, FUEL F", price: 828000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "23390-YZZA1-82", name: "MVP ELEMENT FUEL FIL", price: 448000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "28800-YZZNH", name: "BATTERY,HYBRID 34B19L", price: 730000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "28800-YZZNJ", name: "34B19R HYBRID", price: 730000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "28800-YZZWR", name: "BATTERY LN 3", price: 2640000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "28800-YZZWS", name: "BATTERY 34B19L", price: 780000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "87139-0K030", name: "ELEMENT, AIR REFINER", price: 210000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "88568-BZ050", name: "FILTER ASIR", price: 73000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "9004A-91032", name: "PLUG, SPARK", price: 60000, stockByHps: {1: 4, 2: 4, 3: 4} },
  { code: "9004A-91065", name: "PLUG, SPARK-2", price: 44000, stockByHps: {1: 3, 2: 3, 3: 3} },
  { code: "90080-91161", name: "PLUG,K16R-U11", price: 22000, stockByHps: {1: 4, 2: 4, 3: 4} },
  { code: "90430-12031", name: "GASKET", price: 12000, stockByHps: {1: 5, 2: 5, 3: 5} },
  { code: "90915-TA005-82", name: "FILTER OIL", price: 132000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "90915-YZZD2-82", name: "FILTER ASSY, OIL", price: 102000, stockByHps: {1: 1, 2: 1, 3: 1} },
  { code: "90915-YZZN2-82", name: "OIL FILTER 65X72", price: 97000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "90915-YZZZ2", name: "OIL FILTER", price: 44000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "90919-01258", name: "PLUG, SPARK", price: 25000, stockByHps: {1: 4, 2: 4, 3: 4} },
  { code: "90919-T1004", name: "PLUG, K20HR-U11", price: 33000, stockByHps: {1: 4, 2: 4, 3: 4} },
  { code: "90981-13044-1", name: "BULB", price: 41000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "99132-11230-76", name: "BULB", price: 32000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "99132-12050", name: "BULB 12V,5W", price: 28000, stockByHps: {1: 2, 2: 2, 3: 2} },
  { code: "99132-21230-76", name: "BULB 12V,23W8W", price: 51000, stockByHps: {1: 2, 2: 2, 3: 2} },
];

const JASA_SEED = [
  { name: "Jasa Kunjungan", price: 85000 },
  { name: "Ganti Oli Mesin", price: 100000 },
  { name: "Servis AC Mobil", price: 150000 },
  { name: "Tune Up Berkala", price: 250000 },
  { name: "Servis Rem", price: 120000 },
  { name: "Spooring & Balancing", price: 200000 },
  { name: "Ganti Timing Chain", price: 950000 },
  { name: "Ganti CVT Fluid", price: 450000 },
];

async function main() {
  const defaultPassword = await bcrypt.hash("hps12345", 10);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: { username: "admin", password: defaultPassword, name: "Admin Utama", role: "ADMIN" },
  });

  // --- Migrasi akun lama ---
  // Dulu sempat ada 2 akun untuk orang yang sama: akun bawaan seed (kordinator/hps1/hps2/hps3)
  // dan akun asli yang dibuat manual lewat "Tambah User" (fahmi/bagas/khoirul/alfi) yang
  // benar-benar dipakai login sehari-hari. Blok ini memindahkan semua riwayat (Work Order,
  // Laporan, stok sparepart) dari akun lama ke akun asli, lalu menghapus akun lama secara
  // permanen. Aman dijalankan berkali-kali: begitu akun lama sudah tidak ada, blok ini tidak
  // melakukan apa-apa lagi.
  const legacyMigration = [
    { oldUsername: "kordinator", newUsername: "fahmi" },
    { oldUsername: "hps1", newUsername: "bagas" },
    { oldUsername: "hps2", newUsername: "khoirul" },
    { oldUsername: "hps3", newUsername: "alfi" },
  ];
  for (const { oldUsername, newUsername } of legacyMigration) {
    const oldUser = await prisma.user.findUnique({ where: { username: oldUsername } });
    if (!oldUser) continue;
    const newUser = await prisma.user.findUnique({ where: { username: newUsername } });
    if (!newUser) {
      console.log(`  Peringatan: akun lama "${oldUsername}" ada tapi akun baru "${newUsername}" tidak ditemukan — dilewati, cek manual.`);
      continue;
    }
    await prisma.task.updateMany({ where: { assignedToId: oldUser.id }, data: { assignedToId: newUser.id } });
    await prisma.task.updateMany({ where: { createdById: oldUser.id }, data: { createdById: newUser.id } });
    await prisma.report.updateMany({ where: { submittedById: oldUser.id }, data: { submittedById: newUser.id } });
    await prisma.report.updateMany({ where: { reviewedById: oldUser.id }, data: { reviewedById: newUser.id } });
    const oldStocks = await prisma.sparepartStock.findMany({ where: { userId: oldUser.id } });
    for (const s of oldStocks) {
      await prisma.sparepartStock.upsert({
        where: { sparepartId_userId: { sparepartId: s.sparepartId, userId: newUser.id } },
        update: { qty: { increment: s.qty } },
        create: { sparepartId: s.sparepartId, userId: newUser.id, qty: s.qty },
      });
    }
    await prisma.user.delete({ where: { id: oldUser.id } });
    console.log(`  Migrasi: akun lama "${oldUsername}" digabung ke "${newUsername}" dan dihapus.`);
  }

  await prisma.user.upsert({
    where: { username: "fahmi" },
    update: {
      name: "Muhammad Fahmi Siregar",
      phone: "085370005556",
      photoUrl: "/profile-photos/fahmi.jpg",
    },
    create: {
      username: "fahmi",
      password: defaultPassword,
      name: "Muhammad Fahmi Siregar",
      role: "KORDINATOR",
      phone: "085370005556",
      photoUrl: "/profile-photos/fahmi.jpg",
    },
  });

  // 3 teknisi HPS asli, dipetakan ke plat nomor dari laporan stock.
  // "n" = kunci internal (dipakai untuk stok sparepart, tidak berubah).
  // "hpsNumber" = nomor HPS asli di seragam (badge), dipakai untuk tampilan/profil.
  const hpsSeed = [
    { n: 1, hpsNumber: 8, username: "bagas", name: "Bagas Herlambang", plate: "BK 8624 GO", phone: "085361815148", photoUrl: "/profile-photos/bagas.jpg" },
    { n: 2, hpsNumber: 9, username: "khoirul", name: "Khoirul Anwar HSB", plate: "BK 8584 GT", phone: "085271192148", photoUrl: "/profile-photos/khoirul.jpg" },
    { n: 3, hpsNumber: 7, username: "alfi", name: "Alfi Syahrin", plate: "BK 8625 GO", phone: "085361815147", photoUrl: "/profile-photos/alfi.jpg" },
  ];
  const hpsUsers: Record<number, { id: string }> = {};
  for (const h of hpsSeed) {
    const u = await prisma.user.upsert({
      where: { username: h.username },
      update: { name: h.name, plate: h.plate, hpsNumber: h.hpsNumber, phone: h.phone, photoUrl: h.photoUrl },
      create: {
        username: h.username,
        password: defaultPassword,
        name: h.name,
        role: "HPS",
        hpsNumber: h.hpsNumber,
        plate: h.plate,
        phone: h.phone,
        photoUrl: h.photoUrl,
      },
    });
    hpsUsers[h.n] = { id: u.id };
  }

  const customer = await prisma.customer.upsert({
    where: { id: "seed-customer-1" },
    update: {},
    create: {
      id: "seed-customer-1",
      name: "Budi Santoso",
      phone: "0812-3456-7890",
      address: "Jl. Mawar No. 10, Jakarta Selatan",
    },
  });

  await prisma.vehicle.upsert({
    where: { plateNumber: "B 1234 ABC" },
    update: {},
    create: {
      customerId: customer.id,
      plateNumber: "B 1234 ABC",
      model: "Toyota Avanza",
      year: 2022,
      color: "Putih",
      kelas: classifyKelas("Toyota Avanza"),
    },
  });

  // Sparepart asli + stok per teknisi (sesuai plat masing-masing).
  for (const sp of SPAREPART_SEED) {
    const sparepart = await prisma.sparepart.upsert({
      where: { code: sp.code },
      update: { name: sp.name, price: sp.price },
      create: { code: sp.code, name: sp.name, price: sp.price },
    });
    for (const n of [1, 2, 3]) {
      const hps = hpsUsers[n];
      if (!hps) continue;
      // Hanya diisi sekali di awal (kalau baris stoknya belum ada). Tidak menimpa qty yang
      // sudah berubah karena pemakaian sparepart sehari-hari lewat Work Order/Inventory.
      const existingStock = await prisma.sparepartStock.findUnique({
        where: { sparepartId_userId: { sparepartId: sparepart.id, userId: hps.id } },
      });
      if (!existingStock) {
        await prisma.sparepartStock.create({
          data: { sparepartId: sparepart.id, userId: hps.id, qty: sp.stockByHps[n] ?? 0 },
        });
      }
    }
  }

  for (const j of JASA_SEED) {
    const existing = await prisma.jasa.findFirst({ where: { name: j.name } });
    if (!existing) {
      await prisma.jasa.create({ data: j });
    }
  }

  // Backfill kelas untuk vehicle lama yang belum punya kelas (tidak menimpa yang sudah diisi manual).
  const vehiclesTanpaKelas = await prisma.vehicle.findMany({ where: { kelas: null } });
  for (const v of vehiclesTanpaKelas) {
    const tebakan = classifyKelas(v.model);
    if (tebakan) {
      await prisma.vehicle.update({ where: { id: v.id }, data: { kelas: tebakan } });
    }
  }

  // Katalog jasa resmi Toyota (Flat Rate) — insert sekali, idempotent lewat unique(kategori, nama).
  // Pakai createMany + skipDuplicates agar cepat (ribuan baris) tanpa menimpa data yg sudah ada.
  const katalogSeed = loadJasaKatalogSeed();
  if (katalogSeed.length > 0) {
    const CHUNK = 500;
    let totalBaru = 0;
    for (let i = 0; i < katalogSeed.length; i += CHUNK) {
      const chunk = katalogSeed.slice(i, i + CHUNK);
      const result = await prisma.jasaKatalog.createMany({ data: chunk, skipDuplicates: true });
      totalBaru += result.count;
    }
    console.log(`  Katalog Jasa Flat Rate: ${totalBaru} baru ditambahkan dari ${katalogSeed.length} total di file seed.`);
  }

  console.log("Seed selesai.");
  console.log("Akun (password untuk semua: hps12345):");
  console.log("  admin");
  console.log("  fahmi   -> Muhammad Fahmi Siregar (Koordinator)");
  console.log("  bagas   -> Bagas Herlambang · HPS 08 · BK 8624 GO");
  console.log("  khoirul -> Khoirul Anwar HSB · HPS 09 · BK 8584 GT");
  console.log("  alfi    -> Alfi Syahrin · HPS 07 · BK 8625 GO");
  console.log(`  ${SPAREPART_SEED.length} sparepart asli + stok per teknisi ditanam.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
