import Link from "next/link";
import { StatusBadge } from "@/components/badges";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { addCalendarDays, dayBounds, formatDay, formatTime, todayInZone } from "@/lib/time";

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "appointments.read")) return <Forbidden action="reading the schedule" />;
  const flags = await getFlags();
  const query = await searchParams;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(query.date ?? "") ? (query.date as string) : todayInZone(flags.clinicTimezone);
  const bounds = dayBounds(date, flags.clinicTimezone);
  const [providers, visits] = await Promise.all([
    prisma.provider.findMany({ orderBy: { name: "asc" } }),
    bounds
      ? prisma.appointment.findMany({
          where: { start: { gte: bounds.start, lt: bounds.end } },
          orderBy: { start: "asc" },
          include: { patient: true, reason: true, intake: true },
        })
      : Promise.resolve([]),
  ]);
  const heading = bounds ? formatDay(bounds.start, flags.clinicTimezone) : date;
  return (
    <>
      <header className="page-intro">
        <h1>Day schedule</h1>
        <p>
          {heading}. Times are {flags.clinicTimezone}. Cancelled visits stay on the list so the desk can see them, and they do not block a new booking.
        </p>
      </header>
      <form className="filters" method="get">
        <Link className="btn btn-small" href={`/admin/schedule?date=${addCalendarDays(date, -1)}`}>
          Previous day
        </Link>
        <label className="field">
          Date
          <input className="input" type="date" name="date" defaultValue={date} />
        </label>
        <button className="btn" type="submit">
          Show day
        </button>
        <Link className="btn btn-small" href={`/admin/schedule?date=${addCalendarDays(date, 1)}`}>
          Next day
        </Link>
      </form>
      <div className="schedule-board">
        {providers.map((provider) => {
          const rows = visits.filter((visit) => visit.providerId === provider.id);
          return (
            <section key={provider.id} className="card card-pad stack">
              <header>
                <h2 style={{ margin: 0 }}>{provider.name}</h2>
                <p className="fine">
                  {provider.specialty}
                  {provider.active ? "" : " · paused"}
                </p>
              </header>
              {rows.length === 0 ? <p className="fine">No visits.</p> : null}
              {rows.map((visit) => (
                <article key={visit.id}>
                  <div className="visit-line">
                    <Link href={`/admin/appointments/${visit.id}`}>
                      {formatTime(visit.start, flags.clinicTimezone)}–{formatTime(visit.end, flags.clinicTimezone)}
                    </Link>
                    <StatusBadge status={visit.status} />
                  </div>
                  <p>
                    {visit.patient.name} · {visit.reason.name}
                  </p>
                  <p className="fine">{visit.intake?.completed ? "Intake complete" : "Intake open"}</p>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}
