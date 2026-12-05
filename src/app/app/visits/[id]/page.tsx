import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { StatusBadge } from "@/components/badges";
import { Disclaimer } from "@/components/disclaimer";
import { IntakeFields } from "@/components/intake-fields";
import { requirePatient } from "@/lib/auth";
import { slotBusy, slotPlan } from "@/lib/booking";
import { BOOK_LEAD_MS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { dayBounds, formatTime, formatWhen, todayInZone } from "@/lib/time";
import { cancelOwnVisitAction, rescheduleOwnVisitAction, saveOwnIntakeAction } from "@/server/booking-actions";

export default async function VisitDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requirePatient();
  const { id } = await params;
  const query = await searchParams;
  const flags = await getFlags();
  const visit = await prisma.appointment.findUnique({
    where: { id },
    include: { provider: true, reason: true, intake: true, reminders: { orderBy: { sendAt: "desc" } } },
  });
  if (!visit || visit.patientId !== user.id) notFound();
  const movable = (visit.status === "requested" || visit.status === "confirmed") && visit.start.getTime() > Date.now();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(query.date ?? "") ? (query.date as string) : todayInZone(flags.clinicTimezone);
  const bounds = dayBounds(date, flags.clinicTimezone);
  const nearby = bounds
    ? await prisma.appointment.findMany({
        where: {
          id: { not: visit.id },
          status: { not: "cancelled" },
          start: { lt: bounds.end },
          end: { gt: bounds.start },
          OR: [{ providerId: visit.providerId }, { patientId: user.id }],
        },
        select: { start: true, end: true, providerId: true, patientId: true },
      })
    : [];
  const slots = movable
    ? slotPlan(date, visit.reason.durationMin, flags.clinicTimezone).map((slot) => {
        const providerBusy = slotBusy(slot, nearby.filter((row) => row.providerId === visit.providerId));
        const selfBusy = slotBusy(slot, nearby.filter((row) => row.patientId === user.id));
        const soon = slot.start.getTime() < Date.now() + BOOK_LEAD_MS;
        return { ...slot, open: !providerBusy && !selfBusy && !soon };
      })
    : [];

  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <Link href="/app/visits">My visits</Link>
        </p>
        <h1>{visit.reason.name}</h1>
        <p>
          {visit.provider.name} · {visit.provider.specialty} · {formatWhen(visit.start, flags.clinicTimezone)} – {formatTime(visit.end, flags.clinicTimezone)}
        </p>
      </header>
      <p>
        <StatusBadge status={visit.status} />
      </p>
      <Disclaimer />
      <section className="card card-pad stack" style={{ marginTop: "1rem" }}>
        <h2>Intake checklist</h2>
        <IntakeFields action={saveOwnIntakeAction} appointmentId={visit.id} intake={visit.intake} submitLabel="Save intake" />
      </section>
      {visit.reminders.length > 0 ? (
        <section className="card card-pad" style={{ marginTop: "1rem" }}>
          <h2>Reminder</h2>
          {visit.reminders.map((reminder) => (
            <p key={reminder.id} className="fine">
              {reminder.channel} · {reminder.status} · send at {formatWhen(reminder.sendAt, flags.clinicTimezone)}
            </p>
          ))}
        </section>
      ) : (
        <p className="fine" style={{ marginTop: "0.8rem" }}>
          No in-app reminder is stored for this visit. That happens when reminders are turned off, or after a cancellation.
        </p>
      )}
      {movable ? (
        <section className="stack" style={{ marginTop: "1rem" }}>
          <form className="filters" method="get">
            <label className="field">
              Move to another slot on
              <input className="input" type="date" name="date" defaultValue={date} />
            </label>
            <button className="btn" type="submit">
              Show open slots
            </button>
          </form>
          <ActionForm action={rescheduleOwnVisitAction} className="card card-pad stack" submitLabel="Move visit" pendingLabel="Checking…">
            <input type="hidden" name="appointmentId" value={visit.id} />
            <div className="slots">
              {slots.map((slot) => (
                <label key={slot.value} className={`slot ${slot.open ? "" : "slot-busy"}`}>
                  <input type="radio" name="start" value={slot.value} disabled={!slot.open} />
                  {formatTime(slot.start, flags.clinicTimezone)}
                  {slot.open ? "" : " · unavailable"}
                </label>
              ))}
            </div>
          </ActionForm>
          <ActionForm
            action={cancelOwnVisitAction}
            submitLabel="Cancel this visit"
            submitClassName="btn btn-danger"
            confirmMessage="Cancel this visit and free the slot?"
          >
            <input type="hidden" name="appointmentId" value={visit.id} />
          </ActionForm>
        </section>
      ) : null}
    </>
  );
}
