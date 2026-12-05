import Link from "next/link";
import { StatusBadge } from "@/components/badges";
import { requirePatient } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { formatWhen } from "@/lib/time";

export default async function VisitsPage() {
  const user = await requirePatient();
  const flags = await getFlags();
  const visits = await prisma.appointment.findMany({
    where: { patientId: user.id },
    orderBy: { start: "desc" },
    include: { provider: true, reason: true, intake: true },
  });
  return (
    <>
      <header className="page-intro">
        <h1>My visits</h1>
        <p>Times use {flags.clinicTimezone}. Intake stays on the visit until you mark it complete.</p>
      </header>
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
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
                    <Link href={`/app/visits/${visit.id}`}>{formatWhen(visit.start, flags.clinicTimezone)}</Link>
                  </td>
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
      {visits.length === 0 ? <p className="fine">You have no visits yet.</p> : null}
    </>
  );
}
