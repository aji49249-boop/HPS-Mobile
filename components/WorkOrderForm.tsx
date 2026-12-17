"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KELAS_LABEL, hitungHargaJasaKatalog } from "@/lib/kelas";

type Technician = { id: string; name: string; hpsNumber: number | null; plate: string | null };
type VehicleLite = { id: string; plateNumber: string; model: string; kelas: string | null };
type CustomerLite = { id: string; name: string; phone?: string | null; vehicles: VehicleLite[] };
type Jasa = { id: string; name: string; price: number };
type JasaKatalogItem = {
  id: string;
  kategori: string;
  nama: string;
  flatRate: number;
  difficultyFactor: number;
  luxuryFactorCode: number;
  hargaLangsung: number | null;
};
type Sparepart = { id: string; name: string; code?: string | null; price: number; stocks: { userId: string; qty: number }[] };

function technicianLabel(t: Technician) {
  return t.plate ? `${t.name} · ${t.plate}` : t.name;
}

// Kategori jasa Flat Rate (= "Group Counter Description" di sistem Toyota), diurutkan
// dari yang paling sering dipakai di bengkel HPS.
const JASA_KATEGORI = [
  "OPL",
  "MAINTENANCE",
  "BRAKE",
  "SUSPENSION",
  "STEERING",
  "ENGINE ELECTRICAL",
  "BODY ELECTRICAL",
  "ENGINE COMPONEN",
  "COOLING SYSTEM",
  "FUEL SYSTEM",
  "EXHAUST SYSTEM",
  "POWER TRAIN",
  "BODY EKSTERIOR",
  "BODY REPAIR GC",
  "WARRANTY",
];

type CartItem = {
  key: string;
  type: "jasa" | "jasaKatalog" | "sparepart";
  id: string;
  name: string;
  price: number;
  qty: number;
};

function formatRupiah(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export default function WorkOrderForm({
  technicians,
  customers: initialCustomers,
  jasaList,
  sparepartList,
}: {
  technicians: Technician[];
  customers: CustomerLite[];
  jasaList: Jasa[];
  sparepartList: Sparepart[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState(initialCustomers);
  const [customerId, setCustomerId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [km, setKm] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [locationUrl, setLocationUrl] = useState("");
  const [complaint, setComplaint] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [discount, setDiscount] = useState("0");
  const [ppnEnabled, setPpnEnabled] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [catalogTab, setCatalogTab] = useState<"jasaKatalog" | "sparepart">("jasaKatalog");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [katalogKategori, setKatalogKategori] = useState("");
  const [katalogResults, setKatalogResults] = useState<JasaKatalogItem[]>([]);
  const [katalogLoading, setKatalogLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [ncName, setNcName] = useState("");
  const [ncPhone, setNcPhone] = useState("");
  const [ncPlate, setNcPlate] = useState("");
  const [ncModel, setNcModel] = useState("");
  const [ncError, setNcError] = useState("");
  const [ncLoading, setNcLoading] = useState(false);

  const jasaKunjungan = jasaList.find((j) => j.name.toLowerCase().includes("kunjungan"));
  const selectedCustomer = customers.find((c) => c.id === customerId);
  const selectedVehicle = selectedCustomer?.vehicles.find((v) => v.id === vehicleId) || null;
  const selectedKelas = (selectedVehicle?.kelas as any) || null;

  // Cari di katalog Jasa Flat Rate Toyota lewat API (datanya ribuan baris, tidak di-load semua).
  // Bisa cari lewat Kategori (dropdown) saja, teks Uraian Pekerjaan saja, atau dua-duanya.
  useEffect(() => {
    if (catalogTab !== "jasaKatalog") return;
    const q = catalogQuery.trim();
    if (q.length < 2 && !katalogKategori) {
      setKatalogResults([]);
      return;
    }
    setKatalogLoading(true);
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (q.length >= 2) params.set("q", q);
      if (katalogKategori) params.set("kategori", katalogKategori);
      fetch(`/api/jasa-katalog?${params.toString()}`)
        .then((r) => r.json())
        .then((data) => setKatalogResults(Array.isArray(data) ? data : []))
        .catch(() => setKatalogResults([]))
        .finally(() => setKatalogLoading(false));
    }, 350);
    return () => clearTimeout(timer);
  }, [catalogTab, catalogQuery, katalogKategori]);

  const subtotalJasa = useMemo(
    () => cart.filter((i) => i.type === "jasa" || i.type === "jasaKatalog").reduce((s, i) => s + i.price * i.qty, 0),
    [cart]
  );
  const subtotalPart = useMemo(
    () => cart.filter((i) => i.type === "sparepart").reduce((s, i) => s + i.price * i.qty, 0),
    [cart]
  );
  const discountValue = Math.max(0, Number(discount) || 0);
  const afterDiscount = Math.max(0, subtotalJasa + subtotalPart - discountValue);
  const ppnAmount = ppnEnabled ? Math.round(afterDiscount * 0.11) : 0;
  const grandTotal = afterDiscount + ppnAmount;

  function resetForm() {
    setCustomerId("");
    setVehicleId("");
    setKm("");
    setAssignedToId("");
    setScheduledDate("");
    setLocationUrl("");
    setComplaint("");
    setDiagnosis("");
    setDiscount("0");
    setPpnEnabled(false);
    setCart([]);
  }

  function addToCart(type: "jasa" | "sparepart", item: Jasa | Sparepart) {
    setCart((prev) => {
      const key = `${type}-${item.id}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { key, type, id: item.id, name: item.name, price: item.price, qty: 1 }];
    });
  }

  function addKatalogToCart(item: JasaKatalogItem) {
    if (item.hargaLangsung == null && !selectedKelas) return;
    const price = hitungHargaJasaKatalog(item, item.hargaLangsung == null ? (selectedKelas as any) : null);
    setCart((prev) => {
      const key = `jasaKatalog-${item.id}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { key, type: "jasaKatalog", id: item.id, name: item.nama, price, qty: 1 }];
    });
  }

  function changeQty(key: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, qty } : i)));
  }

  function removeFromCart(key: string) {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }

  async function createCustomerInline() {
    setNcError("");
    if (!ncName || !ncPlate || !ncModel) {
      setNcError("Nama pelanggan, plat nomor, dan model wajib diisi.");
      return;
    }
    setNcLoading(true);
    try {
      const custRes = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: ncName, phone: ncPhone }),
      });
      const custData = await custRes.json();
      if (!custRes.ok) throw new Error(custData.error || "Gagal menambah pelanggan");

      const vehRes = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: custData.id, plateNumber: ncPlate, model: ncModel }),
      });
      const vehData = await vehRes.json();
      if (!vehRes.ok) throw new Error(vehData.error || "Gagal menambah kendaraan");

      const newCustomer: CustomerLite = {
        id: custData.id,
        name: ncName,
        phone: ncPhone,
        vehicles: [{ id: vehData.id, plateNumber: ncPlate, model: ncModel, kelas: vehData.kelas ?? null }],
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      setCustomerId(newCustomer.id);
      setVehicleId(vehData.id);
      setShowNewCustomer(false);
      setNcName("");
      setNcPhone("");
      setNcPlate("");
      setNcModel("");
      setToast("Pelanggan & kendaraan baru ditambahkan.");
      setTimeout(() => setToast(""), 3000);
    } catch (e: any) {
      setNcError(e.message || "Gagal menyimpan.");
    } finally {
      setNcLoading(false);
    }
  }

  async function submit() {
    setError("");
    if (!assignedToId || !scheduledDate) {
      setError("Pilih teknisi dan jadwal terlebih dahulu.");
      return;
    }
    if (cart.length === 0) {
      setError("Tambahkan minimal satu jasa atau sparepart ke keranjang.");
      return;
    }
    setLoading(true);
    const payload = {
      scheduledDate,
      assignedToId,
      customerId: customerId || null,
      vehicleId: vehicleId || null,
      km: km || null,
      complaint,
      diagnosis,
      locationUrl: locationUrl || null,
      discount: discountValue,
      ppnEnabled,
      jasaItems: cart.filter((i) => i.type === "jasa").map((i) => ({ jasaId: i.id, qty: i.qty })),
      jasaKatalogItems: cart
        .filter((i) => i.type === "jasaKatalog")
        .map((i) => ({ jasaKatalogId: i.id, qty: i.qty })),
      sparepartItems: cart
        .filter((i) => i.type === "sparepart")
        .map((i) => ({ sparepartId: i.id, qty: i.qty })),
    };
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Gagal membuat Work Order.");
      return;
    }
    resetForm();
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary text-sm">
        + Buat Work Order Baru
      </button>
    );
  }

  const catalogRaw = catalogTab === "sparepart" ? sparepartList : [];
  const catalog = catalogQuery.trim()
    ? catalogRaw.filter((item: any) => {
        const q = catalogQuery.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          (item.code && String(item.code).toLowerCase().includes(q))
        );
      })
    : catalogRaw;
  const selectedTechnician = technicians.find((t) => t.id === assignedToId);

  function stockForSelectedTechnician(sp: Sparepart) {
    if (!assignedToId) return null;
    const row = (sp.stocks || []).find((s) => s.userId === assignedToId);
    return row ? row.qty : 0;
  }

  return (
    <div className="card relative">
      {toast && (
        <div
          className="absolute top-3 right-3 text-xs px-3 py-1.5 rounded-lg"
          style={{ background: "var(--accent)", color: "var(--accent-text-on)" }}
        >
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
          Buat Work Order Baru
        </p>
        <button
          onClick={() => {
            setOpen(false);
            resetForm();
          }}
          className="btn-secondary text-xs"
        >
          Tutup
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Kolom 1: Data Pelanggan */}
        <div className="card">
          <p className="text-sm font-semibold mb-3">🚗 Data Pelanggan</p>

          <label className="label">Cari Pelanggan</label>
          <div className="flex gap-2 mb-3">
            <select
              className="input"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setVehicleId("");
              }}
            >
              <option value="">- Tanpa pelanggan terdaftar -</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `(${c.phone})` : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewCustomer((s) => !s)}
              className="btn-secondary text-xs shrink-0"
            >
              + Baru
            </button>
          </div>

          {showNewCustomer && (
            <div
              className="rounded-lg border p-3 mb-3 space-y-2"
              style={{ borderColor: "var(--card-border)", background: "var(--bg-soft)" }}
            >
              <p className="text-xs font-semibold">Tambah Pelanggan Baru</p>
              <input
                className="input"
                placeholder="Nama pelanggan *"
                value={ncName}
                onChange={(e) => setNcName(e.target.value)}
              />
              <input
                className="input"
                placeholder="No. HP / WhatsApp"
                value={ncPhone}
                onChange={(e) => setNcPhone(e.target.value)}
              />
              <input
                className="input"
                placeholder="Plat nomor *"
                value={ncPlate}
                onChange={(e) => setNcPlate(e.target.value)}
              />
              <input
                className="input"
                placeholder="Model mobil *"
                value={ncModel}
                onChange={(e) => setNcModel(e.target.value)}
              />
              {ncError && <p className="text-xs" style={{ color: "var(--danger)" }}>{ncError}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={createCustomerInline}
                  disabled={ncLoading}
                  className="btn-primary text-xs"
                >
                  {ncLoading ? "Menyimpan..." : "Simpan"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewCustomer(false)}
                  className="btn-secondary text-xs"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          {selectedCustomer && selectedCustomer.vehicles.length > 0 && (
            <>
              <label className="label">Kendaraan</label>
              <select
                className="input mb-3"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
              >
                <option value="">- Pilih kendaraan -</option>
                {selectedCustomer.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.model} ({v.plateNumber}){v.kelas ? ` — ${KELAS_LABEL[v.kelas as any] ?? v.kelas}` : " — Kelas belum diisi"}
                  </option>
                ))}
              </select>
              {selectedVehicle && !selectedVehicle.kelas && (
                <p className="text-xs mb-3" style={{ color: "var(--danger)" }}>
                  Kendaraan ini belum punya Kelas — Jasa Flat Rate Toyota tidak bisa dipakai sebelum Kelas diisi (menu Pelanggan).
                </p>
              )}
            </>
          )}

          <label className="label">Kilometer (KM)</label>
          <input
            className="input mb-3"
            type="number"
            placeholder="cth. 45000"
            value={km}
            onChange={(e) => setKm(e.target.value)}
          />

          <label className="label">Teknisi Bertugas *</label>
          <select
            className="input mb-3"
            value={assignedToId}
            onChange={(e) => setAssignedToId(e.target.value)}
          >
            <option value="">- Pilih Teknisi -</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {technicianLabel(t)}
              </option>
            ))}
          </select>

          <label className="label">Jadwal *</label>
          <input
            className="input mb-3"
            type="datetime-local"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
          />

          <label className="label">Link Lokasi (Google Maps)</label>
          <input
            className="input"
            type="url"
            placeholder="Tempel link share lokasi dari Google Maps"
            value={locationUrl}
            onChange={(e) => setLocationUrl(e.target.value)}
          />
          <p className="text-xs mt-1" style={{ color: "var(--text-faint)" }}>
            Di Google Maps: cari lokasi tujuan → Bagikan → Salin link, lalu tempel di sini. Teknisi
            bisa klik langsung ke lokasi ini dari HP-nya.
          </p>
        </div>

        {/* Kolom 2: Catatan Detail */}
        <div className="card">
          <p className="text-sm font-semibold mb-3">📝 Catatan Detail</p>
          <label className="label">Keluhan Pelanggan</label>
          <textarea
            className="input mb-3"
            rows={4}
            placeholder="Keluhan awal..."
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
          />
          <label className="label">Hasil Pemeriksaan</label>
          <textarea
            className="input"
            rows={4}
            placeholder="Diagnosa / rekomendasi teknisi..."
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
          />
        </div>

        {/* Kolom 3: Pengaturan Transaksi */}
        <div className="card flex flex-col">
          <p className="text-sm font-semibold mb-3">💳 Pengaturan Transaksi</p>
          <label className="label">Diskon Seluruh Transaksi (Rp)</label>
          <input
            className="input mb-3"
            type="number"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
          <label className="flex items-center justify-between text-sm mb-4">
            <span>Terapkan PPN 11%</span>
            <input
              type="checkbox"
              checked={ppnEnabled}
              onChange={(e) => setPpnEnabled(e.target.checked)}
              className="w-4 h-4"
            />
          </label>

          <div className="billing-card mt-auto">
            <p className="text-sm font-semibold mb-2">Rincian Tagihan</p>
            <div className="text-xs space-y-1 opacity-90">
              <div className="flex justify-between">
                <span>Subtotal Jasa</span>
                <span>{formatRupiah(subtotalJasa)}</span>
              </div>
              <div className="flex justify-between">
                <span>Subtotal Sparepart</span>
                <span>{formatRupiah(subtotalPart)}</span>
              </div>
              {discountValue > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span>- {formatRupiah(discountValue)}</span>
                </div>
              )}
              {ppnEnabled && (
                <div className="flex justify-between">
                  <span>PPN 11%</span>
                  <span>{formatRupiah(ppnAmount)}</span>
                </div>
              )}
            </div>
            <div className="flex justify-between items-baseline mt-2 pt-2 border-t border-white/30">
              <span className="text-sm font-semibold">Grand Total</span>
              <span className="text-lg font-bold">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          {error && <p className="text-xs mt-2" style={{ color: "var(--danger)" }}>{error}</p>}

          <button
            onClick={submit}
            disabled={loading}
            className="btn-primary w-full mt-3 justify-center"
          >
            {loading
              ? "Mengirim..."
              : selectedTechnician
              ? `🔧 Kirim ke ${technicianLabel(selectedTechnician)}`
              : "🔧 Buat Work Order"}
          </button>
        </div>
      </div>

      {/* Katalog Jasa & Part */}
      <div className="card mt-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <p className="text-sm font-semibold">🧰 Katalog Jasa & Part</p>
          <div className="flex items-center gap-2">
            {jasaKunjungan && (
              <button
                type="button"
                onClick={() => addToCart("jasa", jasaKunjungan)}
                className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                style={{ background: "var(--input-bg)", color: "var(--text)", border: "1px dashed var(--accent)" }}
              >
                + Jasa Kunjungan ({formatRupiah(jasaKunjungan.price)})
              </button>
            )}
            <div className="flex gap-1">
            <button
              onClick={() => { setCatalogTab("jasaKatalog"); setCatalogQuery(""); }}
              className="text-xs px-3 py-1.5 rounded-lg font-semibold"
              style={
                catalogTab === "jasaKatalog"
                  ? { background: "var(--input-bg)", color: "var(--text)", border: "2px solid var(--accent)" }
                  : { background: "var(--input-bg)", color: "var(--text-muted)" }
              }
            >
              Jasa Flat Rate (Toyota)
            </button>
            <button
              onClick={() => { setCatalogTab("sparepart"); setCatalogQuery(""); }}
              className="text-xs px-3 py-1.5 rounded-lg font-semibold"
              style={
                catalogTab === "sparepart"
                  ? { background: "var(--input-bg)", color: "var(--text)", border: "2px solid var(--accent)" }
                  : { background: "var(--input-bg)", color: "var(--text-muted)" }
              }
            >
              Sparepart Tersedia
            </button>
            </div>
          </div>
        </div>

        {catalogTab === "jasaKatalog" ? (
          <div className="grid sm:grid-cols-[1fr_1fr] gap-2 mb-3">
            <select
              value={katalogKategori}
              onChange={(e) => setKatalogKategori(e.target.value)}
              className="input"
            >
              <option value="">- Semua Kategori -</option>
              {JASA_KATEGORI.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder="🔍 Cari Uraian Pekerjaan (min. 2 huruf)..."
              className="input"
            />
          </div>
        ) : (
          <input
            type="text"
            value={catalogQuery}
            onChange={(e) => setCatalogQuery(e.target.value)}
            placeholder="🔍 Cari nama atau kode sparepart..."
            className="input mb-3"
          />
        )}

        {catalogTab === "sparepart" && (
          <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>
            {selectedTechnician
              ? `Stok yang ditampilkan di bawah adalah milik ${technicianLabel(selectedTechnician)} — itu yang akan berkurang saat Work Order ini disimpan.`
              : "Pilih teknisi di kolom Data Pelanggan untuk melihat stok sparepart milik teknisi tersebut."}
          </p>
        )}

        {catalogTab === "jasaKatalog" ? (
          <>
            <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>
              {selectedKelas
                ? `Harga Flat Rate dihitung otomatis untuk Kelas kendaraan: ${KELAS_LABEL[selectedKelas as any] ?? selectedKelas}. Kategori OPL dengan harga jual langsung tidak terpengaruh Kelas.`
                : "Pilih pelanggan & kendaraan yang sudah punya Kelas dulu untuk melihat harga Flat Rate (kategori OPL dengan harga jual langsung tetap bisa dipakai tanpa Kelas)."}
            </p>
            {katalogLoading && (
              <p className="text-xs py-3" style={{ color: "var(--text-faint)" }}>
                Mencari...
              </p>
            )}
            {!katalogLoading && catalogQuery.trim().length < 2 && !katalogKategori && (
              <p className="text-xs py-3" style={{ color: "var(--text-faint)" }}>
                Pilih Kategori atau ketik minimal 2 huruf Uraian Pekerjaan untuk mencari (katalog berisi ribuan jenis jasa resmi Toyota).
              </p>
            )}
            {!katalogLoading &&
              (catalogQuery.trim().length >= 2 || katalogKategori) &&
              katalogResults.length === 0 && (
                <p className="text-xs py-3" style={{ color: "var(--text-faint)" }}>
                  Tidak ada jasa yang cocok.
                </p>
              )}
            {!katalogLoading && katalogResults.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs data-table">
                  <thead>
                    <tr className="text-left">
                      <th className="py-1.5 pr-2">No</th>
                      <th className="py-1.5 pr-2">Kategori</th>
                      <th className="py-1.5 pr-2">Uraian Pekerjaan</th>
                      <th className="py-1.5 pr-2 text-right">Flat Rate</th>
                      <th className="py-1.5 pr-2 text-right">Harga</th>
                      <th className="py-1.5 pr-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {katalogResults.map((item, idx) => {
                      const isLangsung = item.hargaLangsung != null;
                      const canShow = isLangsung || !!selectedKelas;
                      const price = canShow ? hitungHargaJasaKatalog(item, isLangsung ? null : (selectedKelas as any)) : null;
                      return (
                        <tr key={item.id}>
                          <td className="py-1.5 pr-2" style={{ color: "var(--text-faint)" }}>
                            {idx + 1}
                          </td>
                          <td className="py-1.5 pr-2" style={{ color: "var(--text-faint)" }}>
                            {item.kategori || "Lainnya"}
                          </td>
                          <td className="py-1.5 pr-2">{item.nama}</td>
                          <td className="py-1.5 pr-2 text-right">{isLangsung ? "Harga langsung" : `${item.flatRate} jam`}</td>
                          <td className="py-1.5 pr-2 text-right font-semibold" style={{ color: "var(--text)" }}>
                            {price !== null ? formatRupiah(price) : "-"}
                          </td>
                          <td className="py-1.5 pr-2 text-right">
                            <button
                              onClick={() => addKatalogToCart(item)}
                              disabled={!canShow}
                              className="btn-secondary text-xs"
                            >
                              + Tambah
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
            {catalog.length === 0 && (
              <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                Belum ada data. Tambahkan dari menu Sparepart & Jasa.
              </p>
            )}
            {catalog.map((item: any) => {
              const stock = catalogTab === "sparepart" ? stockForSelectedTechnician(item) : null;
              return (
                <div
                  key={item.id}
                  className="rounded-lg border p-2.5 flex items-center justify-between"
                  style={{ borderColor: "var(--card-border)" }}
                >
                  <div>
                    <p className="text-xs font-medium">{item.name}</p>
                    <p className="text-xs" style={{ color: "var(--accent)" }}>
                      {formatRupiah(item.price)}
                    </p>
                    {stock !== null && (
                      <p className="text-xs" style={{ color: stock <= 3 ? "var(--danger)" : "var(--text-faint)" }}>
                        Stok: {stock}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => addToCart("sparepart", item)}
                    className="btn-secondary text-xs"
                  >
                    + Tambah
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Keranjang */}
      <div className="card mt-4">
        <p className="text-sm font-semibold mb-3">
          🛒 Keranjang Items {cart.length > 0 && `(${cart.length})`}
        </p>
        {cart.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--text-faint)" }}>
            Belum ada item dipilih.
          </p>
        ) : (
          <div className="space-y-2">
            {cart.map((item) => (
              <div key={item.key} className="flex items-center justify-between text-sm">
                <div>
                  <p>{item.name}</p>
                  <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                    {item.type === "jasa" ? "Jasa" : item.type === "jasaKatalog" ? "Jasa Flat Rate" : "Sparepart"} &middot; {formatRupiah(item.price)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeQty(item.key, item.qty - 1)}
                    className="btn-secondary text-xs px-2"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) => changeQty(item.key, Number(e.target.value))}
                    className="w-14 rounded border px-2 py-1 text-xs text-center"
                    style={{ borderColor: "var(--input-border)", background: "var(--input-bg)" }}
                  />
                  <button
                    type="button"
                    onClick={() => changeQty(item.key, item.qty + 1)}
                    className="btn-secondary text-xs px-2"
                  >
                    +
                  </button>
                  <span className="text-xs w-20 text-right">
                    {formatRupiah(item.price * item.qty)}
                  </span>
                  <button
                    onClick={() => removeFromCart(item.key)}
                    className="text-xs"
                    style={{ color: "var(--danger)" }}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
