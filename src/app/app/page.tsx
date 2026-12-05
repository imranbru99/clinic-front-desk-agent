import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { StatusBadge } from "@/components/badges";
import { requirePatient } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { formatWhen } from "@/lib/time";

export default async function PatientHome() {
  const user = await requirePatient();
  const flags = await getFlags();
  const now = new Date();
  const [upcoming, openIntake] = await Promise.all([
    prisma.appointment.findMany({
      where: { patientId: user.id, start: { gte: now }, status: { not: "cancelled" } },
      orderBy: { start: "asc" },
      take: 3,
      include: { provider: true, reason: true, intake: true },
    }),
    prisma.appointment.count({
      where: { patientId: user.id, status: { in: ["requested", "confirmed"] }, intake: { is: { completed: false } } },
    }),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Your visits</h1>
        <p>Request a slot, then finish the intake checklist. Times are shown in {flags.clinicTimezone}.</p>
      </header>
      <Disclaimer compact />
      <div className="stat-row" style={{ marginTop: "1rem" }}>
        <article className="card card-pad stat">
          <strong>{upcoming.length}</strong>
          <span className="fine">Upcoming visits shown</span>
        </article>
        <article className="card card-pad stat">
          <strong>{openIntake}</strong>
          <span className="fine">Checklists still open</span>
        </article>
      </div>
      <div className="hero-actions">
        <Link className="btn btn-primary" href="/app/book">
          Book a slot
        </Link>
        <Link className="btn" href="/app/visits">
          All visits
        </Link>
      </div>
      <section className="stack" style={{ marginTop: "1.2rem" }}>
        {upcoming.map((visit) => (
          <article key={visit.id} className="card card-pad">
            <div className="visit-line">
              <strong>{formatWhen(visit.start, flags.clinicTimezone)}</strong>
              <StatusBadge status={visit.status} />
            </div>
            <p>
              {visit.reason.name} with {visit.provider.name}
            </p>
            <p className="fine">{visit.intake?.completed ? "Intake complete" : "Intake still open"}</p>
            <p style={{ marginTop: "0.6rem" }}>
              <Link className="btn btn-small" href={`/app/visits/${visit.id}`}>
                Open visit
              </Link>
            </p>
          </article>
        ))}
        {upcoming.length === 0 ? <p className="card card-pad">No upcoming visits. Book a slot when you are ready.</p> : null}
      </section>
    </>
  );
}
