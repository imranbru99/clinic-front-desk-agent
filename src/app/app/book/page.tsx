import { ActionForm } from "@/components/action-form";
import { Disclaimer } from "@/components/disclaimer";
import { slotBusy, slotPlan } from "@/lib/booking";
import { BOOK_LEAD_MS } from "@/lib/constants";
import { requirePatient } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { dayBounds, formatTime, todayInZone } from "@/lib/time";
import { bookVisitAction } from "@/server/booking-actions";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; reason?: string; date?: string }>;
}) {
  const user = await requirePatient();
  const flags = await getFlags();
  const query = await searchParams;
  const [providers, reasons] = await Promise.all([
    prisma.provider.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.visitReason.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  const provider = providers.find((item) => item.id === query.provider) ?? providers[0];
  const reason = reasons.find((item) => item.id === query.reason) ?? reasons[0];
  const date = /^\d{4}-\d{2}-\d{2}$/.test(query.date ?? "") ? (query.date as string) : todayInZone(flags.clinicTimezone);
  const bounds = provider && reason ? dayBounds(date, flags.clinicTimezone) : null;
  const visits = bounds && provider
    ? await prisma.appointment.findMany({
        where: {
          status: { not: "cancelled" },
          start: { lt: bounds.end },
          end: { gt: bounds.start },
          OR: [{ providerId: provider.id }, { patientId: user.id }],
        },
        select: { start: true, end: true, providerId: true, patientId: true },
      })
    : [];
  const slots =
    provider && reason
      ? slotPlan(date, reason.durationMin, flags.clinicTimezone).map((slot) => {
          const providerBusy = slotBusy(
            slot,
            visits.filter((visit) => visit.providerId === provider.id),
          );
          const selfBusy = slotBusy(
            slot,
            visits.filter((visit) => visit.patientId === user.id),
          );
          const soon = slot.start.getTime() < Date.now() + BOOK_LEAD_MS;
          return { ...slot, open: !providerBusy && !selfBusy && !soon, providerBusy, selfBusy, soon };
        })
      : [];

  return (
    <>
      <header className="page-intro">
        <h1>Book a slot</h1>
        <p>
          Clinic hours are 8:00–17:00 in {flags.clinicTimezone}. A slot stays open only if that provider, and you, have no overlapping visit. The save checks again.
        </p>
      </header>
      <Disclaimer />
      {providers.length === 0 || reasons.length === 0 ? (
        <p className="card card-pad" style={{ marginTop: "1rem" }}>
          The clinic has not published a provider and a visit reason yet.
        </p>
      ) : (
        <>
          <form className="filters" method="get" style={{ marginTop: "1rem" }}>
            <label className="field">
              Provider
              <select className="select" name="provider" defaultValue={provider?.id}>
                {providers.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.specialty}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Visit reason
              <select className="select" name="reason" defaultValue={reason?.id}>
                {reasons.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.durationMin} min
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Date
              <input className="input" type="date" name="date" defaultValue={date} required />
            </label>
            <button className="btn" type="submit">
              Show slots
            </button>
          </form>
          <ActionForm action={bookVisitAction} className="card card-pad stack" submitLabel="Request this visit" pendingLabel="Checking the calendar…">
            <input type="hidden" name="providerId" value={provider?.id ?? ""} />
            <input type="hidden" name="reasonId" value={reason?.id ?? ""} />
            <p className="fine">
              {reason?.name} is {reason?.durationMin} minutes with {provider?.name}.
            </p>
            <div className="slots">
              {slots.map((slot) => (
                <label key={slot.value} className={`slot ${slot.open ? "" : "slot-busy"}`}>
                  <input type="radio" name="start" value={slot.value} disabled={!slot.open} required={slot.open} />
                  {formatTime(slot.start, flags.clinicTimezone)}
                  {slot.open ? "" : slot.selfBusy ? " · you are busy" : slot.providerBusy ? " · booked" : " · past"}
                </label>
              ))}
            </div>
            {slots.every((slot) => !slot.open) ? <p className="fine">No open slots on this day. Try another date.</p> : null}
          </ActionForm>
        </>
      )}
    </>
  );
}
