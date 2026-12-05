import Link from "next/link";
import { BarChart } from "@/components/charts";
import { Disclaimer } from "@/components/disclaimer";
import { StatusBadge } from "@/components/badges";
import { APPOINTMENT_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { dayBounds, formatTime, todayInZone } from "@/lib/time";

export default async function AdminHome() {
  const flags = await getFlags();
  const today = todayInZone(flags.clinicTimezone);
  const bounds = dayBounds(today, flags.clinicTimezone);
  const [grouped, providers, todayVisits, noShow] = await Promise.all([
    prisma.appointment.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.provider.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    bounds
      ? prisma.appointment.findMany({
          where: { start: { gte: bounds.start, lt: bounds.end } },
          orderBy: { start: "asc" },
          include: { patient: true, provider: true, reason: true },
          take: 12,
        })
      : Promise.resolve([]),
    prisma.appointment.count({ where: { status: "no-show" } }),
  ]);
  const counts = new Map(grouped.map((row) => [row.status, row._count._all]));
  const byProvider = await prisma.appointment.groupBy({
    by: ["providerId"],
    where: { status: { not: "cancelled" } },
    _count: { _all: true },
  });
  const providerNames = await prisma.provider.findMany({ select: { id: true, name: true } });
  const nameOf = new Map(providerNames.map((provider) => [provider.id, provider.name]));
  return (
    <>
      <header className="page-intro">
        <h1>Front desk</h1>
        <p>
          {flags.clinicName}. Today is shown in {flags.clinicTimezone}. Reminders are {flags.remindersEnabled ? "on" : "off"}.
        </p>
      </header>
      <Disclaimer compact />
      <div className="stat-row" style={{ marginTop: "1rem" }}>
        <article className="card card-pad stat">
          <strong>{noShow}</strong>
          <span className="fine">No-shows on the books</span>
        </article>
        <article className="card card-pad stat">
          <strong>{counts.get("arrived") ?? 0}</strong>
          <span className="fine">Arrived</span>
        </article>
        <article className="card card-pad stat">
          <strong>{counts.get("confirmed") ?? 0}</strong>
          <span className="fine">Confirmed</span>
        </article>
        <article className="card card-pad stat">
          <strong>{providers.length}</strong>
          <span className="fine">Active providers</span>
        </article>
      </div>
      <div className="split" style={{ marginTop: "1rem" }}>
        <BarChart
          title="Appointments by status"
          items={APPOINTMENT_STATUSES.map((status) => ({ label: status, value: counts.get(status) ?? 0 }))}
        />
        <BarChart
          title="Visits by provider"
          items={byProvider.map((row) => ({ label: nameOf.get(row.providerId) ?? "Provider", value: row._count._all }))}
        />
      </div>
      <section style={{ marginTop: "1.2rem" }}>
        <div className="visit-line">
          <h2>Today</h2>
          <Link className="btn btn-small" href={`/admin/schedule?date=${today}`}>
            Open the day
          </Link>
        </div>
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Provider</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {todayVisits.map((visit) => (
                  <tr key={visit.id}>
                    <td>
                      <Link href={`/admin/appointments/${visit.id}`}>{formatTime(visit.start, flags.clinicTimezone)}</Link>
                    </td>
                    <td>{visit.patient.name}</td>
                    <td>{visit.provider.name}</td>
                    <td>{visit.reason.name}</td>
                    <td>
                      <StatusBadge status={visit.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {todayVisits.length === 0 ? <p className="fine">No visits start today.</p> : null}
      </section>
    </>
  );
}
