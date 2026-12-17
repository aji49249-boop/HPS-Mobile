import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import StatusBadge from "@/components/StatusBadge";
import StatCard from "@/components/StatCard";
import TaskActions from "./TaskActions";
import TaskItemsPanel from "@/components/TaskItemsPanel";
import ProfileCard from "@/components/ProfileCard";

const TZ = "Asia/Jakarta";

function dayKey(d: Date) {
  // yyyy-mm-dd berdasarkan zona waktu Jakarta, supaya "hari ini/besok/lusa"
  // selalu benar untuk teknisi di Indonesia, terlepas dari zona waktu server.
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

function dayLabel(d: Date) {
  return d.toLocaleDateString("id-ID", {
    timeZone: TZ,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default async function HpsDashboard() {
  const session = await auth();
  const user = session!.user as any;
  const me = await prisma.user.findUnique({ where: { id: user.id } });

  const [tasks, jasaList, sparepartList] = await Promise.all([
    prisma.task.findMany({
      where: { assignedToId: user.id },
      include: {
        customer: true,
        vehicle: true,
        report: true,
        jasaItems: { include: { jasa: true, jasaKatalog: true } },
        spareparts: { include: { sparepart: true } },
      },
      orderBy: { scheduledDate: "asc" },
    }),
    prisma.jasa.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.sparepart.findMany({ orderBy: { name: "asc" } }),
  ]);

  const upcoming = tasks.filter((t) => t.status !== "DONE" && t.status !== "CANCELLED");
  const doneCount = tasks.filter((t) => t.status === "DONE").length;
  const approvedCount = tasks.filter((t) => t.report?.status === "APPROVED").length;

  const now = new Date();
  const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayAfterDate = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const todayKey = dayKey(now);
  const tomorrowKey = dayKey(tomorrowDate);
  const dayAfterKey = dayKey(dayAfterDate);

  const bucket = (key: string) => upcoming.filter((t) => dayKey(new Date(t.scheduledDate)) === key);

  const todayTasks = bucket(todayKey);
  const tomorrowTasks = bucket(tomorrowKey);
  const dayAfterTasks = bucket(dayAfterKey);
  const bookedIds = new Set([...todayTasks, ...tomorrowTasks, ...dayAfterTasks].map((t) => t.id));
  const otherTasks = upcoming.filter((t) => !bookedIds.has(t.id));

  function renderTaskCard(t: (typeof tasks)[number]) {
    return (
      <div key={t.id} className="card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-sm">{t.title}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
              {t.customer?.name ?? "-"} &middot;{" "}
              {t.vehicle ? `${t.vehicle.model} (${t.vehicle.plateNumber})` : "-"}
            </p>
            {t.customer?.phone && (
              <a
                href={`tel:${t.customer.phone}`}
                className="inline-flex items-center gap-1 mt-0.5 text-xs font-semibold"
                style={{ color: "var(--c-blue)" }}
              >
                📞 {t.customer.phone}
              </a>
            )}
            <p className="text-xs mt-0.5" style={{ color: "var(--text-faint)" }}>
              Jadwal: {new Date(t.scheduledDate).toLocaleString("id-ID", { timeZone: TZ })}
            </p>
            {t.complaint && (
              <p className="text-xs mt-2" style={{ color: "var(--text)" }}>
                Keluhan: {t.complaint}
              </p>
            )}
            {(t as any).locationUrl && (
              <a
                href={(t as any).locationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-2 text-xs font-semibold"
                style={{ color: "var(--c-blue)" }}
              >
                📍 Buka Lokasi di Maps
              </a>
            )}
          </div>
          <StatusBadge status={t.status} />
        </div>
        <TaskItemsPanel task={t} jasaList={jasaList} sparepartList={sparepartList} />
        <TaskActions task={t} />
      </div>
    );
  }

  function renderSection(label: string, dateForHeader: Date, list: typeof tasks) {
    return (
      <section className="mb-6">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            {label}{" "}
            <span className="font-normal text-xs" style={{ color: "var(--text-faint)" }}>
              ({list.length})
            </span>
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {dayLabel(dateForHeader)}
          </p>
        </div>
        <div className="space-y-3">
          {list.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-faint)" }}>
              Tidak ada bookingan.
            </p>
          ) : (
            list.map(renderTaskCard)
          )}
        </div>
      </section>
    );
  }

  return (
    <AppShell
      name={user.name}
      role="HPS"
      hpsNumber={user.hpsNumber}
      pageTitle="Bookingan Saya"
      pageSubtitle="Jadwal servis yang dikirim Kordinator untuk Anda"
    >
      {me && (
        <ProfileCard
          name={me.name}
          roleLabel={`Teknisi HPS ${me.hpsNumber != null ? String(me.hpsNumber).padStart(2, "0") : "-"} · Service Technician`}
          phone={me.phone}
          photoUrl={me.photoUrl}
          plateLabel={me.plate ? `Plat ${me.plate}` : undefined}
          active={me.active}
        />
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Tugas Aktif" value={upcoming.length} icon="🔧" />
        <StatCard label="Selesai" value={doneCount} icon="✅" />
        <StatCard label="Disetujui" value={approvedCount} icon="👍" />
        <StatCard label="Total Tugas" value={tasks.length} icon="📋" tone="neutral" />
      </div>

      {renderSection("📅 Hari Ini", now, todayTasks)}
      {renderSection("➡️ Besok", tomorrowDate, tomorrowTasks)}
      {renderSection("⏭️ Lusa", dayAfterDate, dayAfterTasks)}

      {otherTasks.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text)" }}>
            Bookingan Lainnya{" "}
            <span className="font-normal text-xs" style={{ color: "var(--text-faint)" }}>
              ({otherTasks.length})
            </span>
          </h2>
          <div className="space-y-3">{otherTasks.map(renderTaskCard)}</div>
        </section>
      )}
    </AppShell>
  );
}
