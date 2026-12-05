import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { StatusBadge } from "@/components/badges";
import { Forbidden } from "@/components/forbidden";
import { APPOINTMENT_STATUSES, isAppointmentStatus } from "@/lib/constants";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { formatWhen, todayInZone } from "@/lib/time";
import { createAppointmentAction } from "@/server/desk-actions";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; provider?: string; date?: string }>;
}) {
  const user = await requireDesk();
  if (!hasPermission(user, "appointments.read")) return <Forbidden action="reading visits" />;
  const flags = await getFlags();
  const query = await searchParams;
  const canManage = hasPermission(user, "appointments.manage");
  const status = query.status && isAppointmentStatus(query.status) ? query.status : "";
  const [providers, reasons, patients, visits] = await Promise.all([
    prisma.provider.findMany({ orderBy: { name: "asc" } }),
    prisma.visitReason.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { role: { name: "USER" }, active: true }, orderBy: { name: "asc" } }),
    prisma.appointment.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(query.provider ? { providerId: query.provider } : {}),
        ...(query.date ? { start: { gte: new Date(`${query.date}T00:00:00.000Z`) } } : {}),
      },
      orderBy: { start: "desc" },
      take: 80,
      include: { patient: true, provider: true, reason: true, intake: true },
    }),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Visits</h1>
        <p>Create a visit in clinic time ({flags.clinicTimezone}). Overlap is rejected for that provider and for that patient.</p>
      </header>
      <form className="filters" method="get">
        <label className="field">
          Status
          <select className="select" name="status" defaultValue={status}>
            <option value="">Any</option>
            {APPOINTMENT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Provider
          <select className="select" name="provider" defaultValue={query.provider ?? ""}>
            <option value="">Any</option>
            {providers.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          From date (UTC filter)
          <input className="input" type="date" name="date" defaultValue={query.date ?? ""} />
        </label>
        <button className="btn" type="submit">
          Filter
        </button>
      </form>
      {canManage ? (
        <ActionForm action={createAppointmentAction} className="card card-pad form-grid" submitLabel="Create visit" pendingLabel="Checking the calendar…">
          <div className="split">
            <label className="field">
              Patient
              <select className="select" name="patientId" required defaultValue="">
                <option value="" disabled>
                  Choose
                </option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name} · {patient.email}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Provider
              <select className="select" name="providerId" required>
                {providers.filter((provider) => provider.active).map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Reason
              <select className="select" name="reasonId" required>
                {reasons.map((reason) => (
                  <option key={reason.id} value={reason.id}>
                    {reason.name} · {reason.durationMin} min
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Start ({flags.clinicTimezone})
              <input className="input" type="datetime-local" name="start" required defaultValue={`${todayInZone(flags.clinicTimezone)}T09:00`} />
            </label>
            <label className="field">
              Status
              <select className="select" name="status" defaultValue="requested">
                {APPOINTMENT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </ActionForm>
      ) : null}
      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Patient</th>
                <th>Provider</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Intake</th>
              </tr>
            </thead>
            <tbody>
              {visits.map((visit) => (
                <tr key={visit.id}>
                  <td>
                    <Link href={`/admin/appointments/${visit.id}`}>{formatWhen(visit.start, flags.clinicTimezone)}</Link>
                  </td>
                  <td>{visit.patient.name}</td>
                  <td>{visit.provider.name}</td>
                  <td>{visit.reason.name}</td>
                  <td>
                    <StatusBadge status={visit.status} />
                  </td>
                  <td>{visit.intake?.completed ? "Complete" : "Open"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
