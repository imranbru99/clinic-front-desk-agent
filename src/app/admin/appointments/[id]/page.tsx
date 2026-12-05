import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { StatusBadge } from "@/components/badges";
import { Disclaimer } from "@/components/disclaimer";
import { IntakeFields } from "@/components/intake-fields";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { APPOINTMENT_STATUSES } from "@/lib/constants";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { formatWhen, toDateTimeLocal } from "@/lib/time";
import { deleteAppointmentAction, deleteIntakeAction, rescheduleDeskAction, resetIntakeAction, saveDeskIntakeAction, setStatusAction } from "@/server/desk-actions";

export default async function AppointmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "appointments.read")) return <Forbidden action="reading visits" />;
  const { id } = await params;
  const flags = await getFlags();
  const visit = await prisma.appointment.findUnique({
    where: { id },
    include: { patient: true, provider: true, reason: true, intake: true, reminders: true },
  });
  if (!visit) notFound();
  const canManage = hasPermission(user, "appointments.manage");
  const canIntake = hasPermission(user, "intakes.manage");
  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <Link href="/admin/appointments">Visits</Link>
        </p>
        <h1>
          {visit.patient.name} · {visit.reason.name}
        </h1>
        <p>
          {visit.provider.name} · {formatWhen(visit.start, flags.clinicTimezone)} to {formatWhen(visit.end, flags.clinicTimezone)} · {visit.reason.durationMin} min
        </p>
      </header>
      <p>
        <StatusBadge status={visit.status} /> <span className="fine">{visit.patient.email}</span>
      </p>
      <Disclaimer compact />
      {canManage ? (
        <section className="split" style={{ marginTop: "1rem" }}>
          <div className="card card-pad stack">
            <h2>Status</h2>
            <div className="row-actions">
              {APPOINTMENT_STATUSES.map((status) => (
                <ActionForm key={status} action={setStatusAction} submitLabel={status} submitClassName="btn btn-small">
                  <input type="hidden" name="appointmentId" value={visit.id} />
                  <input type="hidden" name="status" value={status} />
                </ActionForm>
              ))}
            </div>
            <p className="fine">Reopening a cancelled visit checks overlap again. Cancelling clears a pending reminder.</p>
          </div>
          <ActionForm action={rescheduleDeskAction} className="card card-pad form-grid" submitLabel="Reschedule">
            <input type="hidden" name="appointmentId" value={visit.id} />
            <label className="field">
              New start ({flags.clinicTimezone})
              <input className="input" type="datetime-local" name="start" required defaultValue={toDateTimeLocal(visit.start, flags.clinicTimezone)} />
            </label>
            <p className="hint">End time follows the visit reason length. The provider lock runs before the row is updated.</p>
          </ActionForm>
        </section>
      ) : null}
      <section className="card card-pad stack" style={{ marginTop: "1rem" }}>
        <h2>Intake</h2>
        {canIntake ? (
          <IntakeFields action={saveDeskIntakeAction} appointmentId={visit.id} intake={visit.intake} submitLabel="Save intake" />
        ) : (
          <p className="fine">You can read this checklist. Editing it needs the intake permission.</p>
        )}
        {visit.intake ? (
          <dl className="fine">
            <div>Last 4 on file: {visit.intake.memberIdLast4 || "—"}</div>
            <div>Completed: {visit.intake.completed ? "yes" : "no"}</div>
          </dl>
        ) : (
          <p className="fine">No intake row yet. Saving the form creates one.</p>
        )}
        {canIntake && visit.intake ? (
          <div className="row-actions">
            <ActionForm action={resetIntakeAction} submitLabel="Reset intake" submitClassName="btn btn-small" confirmMessage="Clear the intake notes?">
              <input type="hidden" name="appointmentId" value={visit.id} />
            </ActionForm>
            <ActionForm action={deleteIntakeAction} submitLabel="Delete intake row" submitClassName="btn btn-small btn-danger" confirmMessage="Delete the intake row?">
              <input type="hidden" name="id" value={visit.intake.id} />
            </ActionForm>
          </div>
        ) : null}
      </section>
      <section className="card card-pad" style={{ marginTop: "1rem" }}>
        <h2>Reminders</h2>
        {visit.reminders.length === 0 ? <p className="fine">None stored.</p> : null}
        {visit.reminders.map((reminder) => (
          <p key={reminder.id}>
            <StatusBadge status={reminder.status} /> {reminder.channel} · {formatWhen(reminder.sendAt, flags.clinicTimezone)}
          </p>
        ))}
      </section>
      {canManage ? (
        <div style={{ marginTop: "1rem" }}>
          <ActionForm
            action={deleteAppointmentAction}
            submitLabel="Delete visit"
            submitClassName="btn btn-danger"
            confirmMessage="Delete this visit, its intake, and its reminders?"
          >
            <input type="hidden" name="appointmentId" value={visit.id} />
          </ActionForm>
        </div>
      ) : null}
    </>
  );
}
