const TZ = "Asia/Jakarta";

// Jatah towing dibatasi 1 per hari (berdasarkan kalender Jakarta, WIB = UTC+7 sepanjang
// tahun, tidak ada perubahan jam musim panas, jadi batas hari bisa dihitung langsung).
export function jakartaDayRange(d: Date) {
  const key = d.toLocaleDateString("en-CA", { timeZone: TZ }); // yyyy-mm-dd
  const start = new Date(`${key}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { key, start, end };
}

export const TOWING_DAILY_QUOTA = 1;
