# HPS - Home Premier Service

Aplikasi manajemen bengkel servis Toyota ke rumah customer, dengan tampilan ala "Bengkel App" (sidebar, kartu rounded, tema gelap-hijau/terang-ungu yang bisa diganti) dan 3 peran:

- **Admin** — akses paling lengkap: kelola user (termasuk Kordinator), bank data (customer, kendaraan, sparepart & jasa), plus semua fitur Kordinator.
- **Kordinator** — buat & kelola Work Order, approve/reject laporan, lihat statistik performa tim, lihat data pelanggan (read-only).
- **HPS** (Teknisi) — lihat tugas sendiri, mulai kerja, kirim laporan + foto bukti, lihat riwayat, cek stok sparepart sendiri ("Stok Saya"). Stok sparepart dipisah per teknisi (per plat nomor kendaraan), bukan satu gudang bersama.

Dibangun dengan **Next.js 14 (App Router)**, **Prisma + PostgreSQL**, dan **NextAuth** (Credentials/username-password). Siap deploy ke **Vercel**.

---

## 1. Jalankan di Lokal

```bash
npm install
cp .env.example .env
```

Isi `.env` dengan koneksi database PostgreSQL (lihat langkah 2), lalu:

```bash
npx prisma migrate dev --name init
npm run seed      # membuat akun + katalog jasa & 36 sparepart asli + stok per teknisi
npm run dev
```

Buka `http://localhost:3000`.

### Akun (dibuat oleh seed)

| Username   | Password  | Role       | Keterangan                  |
|------------|-----------|------------|------------------------------|
| admin      | hps12345  | Admin      |                               |
| kordinator | hps12345  | Kordinator | M.Fahmi Siregar               |
| hps1       | hps12345  | Teknisi    | Andi · BK 8624 GO             |
| hps2       | hps12345  | Teknisi    | Rudi · BK 8584 GT              |
| hps3       | hps12345  | Teknisi    | Dedi · BK 8625 GO              |

Data sparepart & stok awal di `prisma/seed.ts` diambil dari laporan stock asli per plat nomor
(THS Adam Malik) — 36 item dengan harga dan kuantitas nyata, dibagi per teknisi sesuai plat.

**Segera ganti password ini setelah deploy** (lewat menu "Kelola User" → Reset Password, sebagai Admin).
Untuk menambah/mengubah teknisi, gunakan menu "Kelola User" (tombol "Ubah" untuk edit, termasuk
nama, plat nomor, dan nomor HPS).

---

## 2. Siapkan Database (sebelum deploy)

Aplikasi butuh PostgreSQL. Pilihan termudah yang terintegrasi dengan Vercel:

1. **Vercel Postgres**: di dashboard project Vercel → tab **Storage** → **Create Database** → Postgres. Vercel otomatis mengisi env var `DATABASE_URL` & `DIRECT_URL` (atau `POSTGRES_PRISMA_URL`/`POSTGRES_URL_NON_POOLING` — sesuaikan nama env di `prisma/schema.prisma` bila berbeda).
2. Alternatif: **Neon** (neon.tech) atau **Supabase** — buat project, salin connection string ke `DATABASE_URL` dan `DIRECT_URL`.

---

## 3. Deploy ke Vercel

1. Push folder ini ke repo GitHub Anda.
2. Di [vercel.com](https://vercel.com) → **New Project** → import repo tersebut.
3. Tambahkan Environment Variables di Vercel (Settings → Environment Variables):
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `AUTH_SECRET` (generate dengan `openssl rand -base64 32`)
   - `NEXTAUTH_URL` → isi dengan URL produksi Anda, mis. `https://hps-app.vercel.app`
4. Deploy. Build command sudah otomatis menjalankan `prisma generate`.
5. **Jalankan migrasi database** sekali setelah deploy pertama. Paling mudah lewat Vercel CLI dari komputer Anda:
   ```bash
   vercel env pull .env.production.local
   npx prisma migrate deploy
   npm run seed
   ```
6. Login dengan akun demo, lalu segera buat akun Admin baru / ganti password dari akun demo di atas.

---

## 4. Struktur Halaman (sidebar per role)

**Teknisi HPS:** Dashboard (tugas aktif) · Riwayat · Pengaturan

**Kordinator:** Dashboard · Work Order · Laporan & Approval · Pelanggan & Kendaraan (read-only) · Pengaturan

**Admin:** Dashboard · Work Order · Laporan & Approval · Pelanggan & Kendaraan · Sparepart & Jasa · Kelola User · Pengaturan

## 5. Alur Kerja Work Order

1. **Kordinator/Admin** membuka **Work Order** → **Buat Work Order Baru**: cari pelanggan terdaftar atau tambah pelanggan+kendaraan baru langsung di form, isi kilometer, pilih teknisi & jadwal, isi keluhan pelanggan & hasil pemeriksaan, pilih jasa/sparepart dari katalog ke keranjang, atur diskon & PPN — rincian tagihan (subtotal jasa, subtotal part, diskon, PPN, grand total) terhitung otomatis dan **dihitung ulang di server** saat disimpan (anti-manipulasi dari client).
2. **HPS** melihat tugas di dashboardnya → klik **Mulai Kerjakan** → setelah selesai, isi **Laporan** (catatan + foto) → status tugas jadi "Selesai", laporan berstatus "Menunggu Review".
3. **Kordinator/Admin** mereview laporan di halaman **Laporan & Approval**: **Setujui** (final) atau **Tolak & Minta Revisi** (tugas kembali ke status "Dikerjakan", HPS mengirim ulang laporan).
4. **Admin** mengelola bank data (pelanggan, kendaraan, sparepart + stok, katalog jasa) dan akun user (tambah, nonaktifkan, reset password, hapus) — yang tidak bisa diakses Kordinator maupun HPS.

## 6. Tema

Pengguna bisa mengganti tema di halaman **Pengaturan** (atau tombol cepat di pojok kanan atas): **Gelap + Hijau** (default) atau **Terang + Ungu**. Pilihan disimpan di `localStorage` browser masing-masing, jadi tidak perlu tersimpan di database.

## 7. Catatan Teknis & Pengembangan Lanjutan

- **Foto laporan** saat ini disimpan sebagai base64 langsung di database (praktis untuk mulai, tanpa setup tambahan). Untuk volume foto besar/produksi jangka panjang, disarankan upgrade ke [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) agar database tetap ringan.
- Setiap item jasa/sparepart yang dipakai di suatu Work Order menyimpan **snapshot harga** (`priceSnap`) saat transaksi dibuat, supaya histori tidak berubah walau harga master di katalog diubah belakangan.
- Tabel `AppConfig` di `prisma/schema.prisma` disediakan sebagai tempat menyimpan pengaturan sistem lain (mis. info bengkel, printer) — bisa dikembangkan sesuai kebutuhan Admin.
- Semua proteksi akses berdasarkan role dilakukan di `middleware.ts` (routing halaman) dan `lib/apiAuth.ts` (API). Setiap endpoint API sudah memvalidasi role sebelum mengizinkan akses/perubahan data, dan setiap query yang hasilnya dikirim ke client component selalu memakai `select` agar kolom `password` (hash) tidak pernah ikut terkirim ke browser.
