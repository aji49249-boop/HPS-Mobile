type ProfileCardProps = {
  name: string;
  roleLabel: string;
  phone?: string | null;
  photoUrl?: string | null;
  plateLabel?: string | null;
  active?: boolean;
};

function waNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  return digits;
}

export default function ProfileCard({
  name,
  roleLabel,
  phone,
  photoUrl,
  plateLabel,
  active = true,
}: ProfileCardProps) {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 480,
        borderRadius: 20,
        background: "#0a1024",
        overflow: "hidden",
        boxShadow:
          "0 1px 2px rgba(0,0,0,0.25), 0 16px 40px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.06)",
        marginBottom: 24,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(165deg, #13203f 0%, #0a1024 60%, #1a0a14 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "repeating-linear-gradient(118deg, rgba(255,255,255,0.035) 0 10px, transparent 10px 42px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -40,
          right: -60,
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(225,6,0,0.35) 0%, rgba(225,6,0,0) 70%)",
          filter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 4,
          background:
            "linear-gradient(90deg, #e10600 0%, #e10600 60%, #f3f4f6 60%, #f3f4f6 72%, #e10600 72%)",
        }}
      />

      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 14, padding: "22px 24px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ color: "#ffffff", fontSize: 16, fontWeight: 800, letterSpacing: "0.01em" }}>
            HPS | PROFIL PETUGAS
          </div>
          <div
            style={{
              background: active ? "rgba(74,222,128,0.16)" : "rgba(248,113,113,0.16)",
              color: active ? "#4ade80" : "#f87171",
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: "0.06em",
              padding: "5px 12px",
              borderRadius: 999,
              boxShadow: active
                ? "inset 0 0 0 1px rgba(74,222,128,0.3)"
                : "inset 0 0 0 1px rgba(248,113,113,0.3)",
            }}
          >
            {active ? "AKTIF" : "NONAKTIF"}
          </div>
        </div>

        <div style={{ height: 1, background: "rgba(255,255,255,0.14)" }} />

        <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
          <div
            style={{
              flex: "0 0 96px",
              width: 96,
              height: 96,
              borderRadius: 14,
              padding: 2,
              background:
                "linear-gradient(145deg, #e10600, #7a0000 60%, #f3f4f6 60.5%, #f3f4f6 64%, #7a0000 64.5%)",
              boxShadow: "0 6px 16px rgba(0,0,0,0.4)",
            }}
          >
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={`Foto ${name}`}
                style={{ width: "100%", height: "100%", borderRadius: 12, objectFit: "cover", display: "block", background: "#0a1024" }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: 12,
                  background: "#0a1024",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "rgba(255,255,255,0.4)",
                  fontSize: 10,
                  textAlign: "center",
                  padding: 4,
                }}
              >
                Foto belum ada
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6, paddingTop: 2 }}>
            <div style={{ color: "#ffffff", fontSize: 18, fontWeight: 900, letterSpacing: "0.01em", lineHeight: 1.15 }}>
              {name}
            </div>
            <div style={{ color: "#8da2c0", fontSize: 13, fontWeight: 600 }}>{roleLabel}</div>
            {phone && (
              <div style={{ color: "#ffffff", fontSize: 16, fontWeight: 800, marginTop: 2 }}>{phone}</div>
            )}
            {phone && (
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <a
                  href={`https://wa.me/${waNumber(phone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: "7px 14px",
                    borderRadius: 999,
                    background: "rgba(74,222,128,0.16)",
                    color: "#4ade80",
                    fontSize: 12,
                    fontWeight: 800,
                    boxShadow: "inset 0 0 0 1px rgba(74,222,128,0.25)",
                    textDecoration: "none",
                  }}
                >
                  WhatsApp
                </a>
                <a
                  href={`tel:${phone.replace(/\D/g, "")}`}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 999,
                    background: "rgba(96,165,250,0.16)",
                    color: "#60a5fa",
                    fontSize: 12,
                    fontWeight: 800,
                    boxShadow: "inset 0 0 0 1px rgba(96,165,250,0.25)",
                    textDecoration: "none",
                  }}
                >
                  Telepon
                </a>
              </div>
            )}
          </div>
        </div>

        <div style={{ height: 1, background: "rgba(255,255,255,0.14)", marginTop: 4 }} />

        <div style={{ color: "#8da2c0", fontSize: 11, fontWeight: 700, letterSpacing: "0.02em" }}>
          {plateLabel ? `${plateLabel} · ` : ""}HOME PREMIER SERVICE | BY TOYOTA
        </div>
      </div>
    </div>
  );
}
