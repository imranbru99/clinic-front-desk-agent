import Link from "next/link";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { formatWhen } from "@/lib/time";

export default async function IntakesPage({ searchParams }: { searchParams: Promise<{ completed?: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "intakes.read")) return <Forbidden action="reading intakes" />;
  const flags = await getFlags();
  const query = await searchParams;
  const completed = query.completed === "yes" ? true : query.completed === "no" ? false : undefined;
  const intakes = await prisma.intake.findMany({
    where: completed === undefined ? {} : { completed },
    orderBy: { updatedAt: "desc" },
    take: 80,
    include: { appointment: { include: { patient: true, provider: true, reason: true } } },
  });
  return (
    <>
      <header className="page-intro">
        <h1>Intakes</h1>
        <p>Notes are shown as stored. Edit them on the visit. The member ID column is the last four digits only.</p>
      </header>
      <form className="filters" method="get">
        <label className="field">
          Completed
          <select className="select" name="completed" defaultValue={query.completed ?? ""}>
            <option value="">Any</option>
            <option value="yes">Complete</option>
            <option value="no">Open</option>
          </select>
        </label>
        <button className="btn" type="submit">
          Filter
        </button>
      </form>
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Visit</th>
                <th>Patient</th>
                <th>Last 4</th>
                <th>Reason note</th>
                <th>Done</th>
              </tr>
            </thead>
            <tbody>
              {intakes.map((intake) => (
                <tr key={intake.id}>
                  <td>
                    <Link href={`/admin/appointments/${intake.appointmentId}`}>
                      {formatWhen(intake.appointment.start, flags.clinicTimezone)}
                    </Link>
                    <div className="fine">{intake.appointment.reason.name}</div>
                  </td>
                  <td>{intake.appointment.patient.name}</td>
                  <td className="tabular">{intake.memberIdLast4 || "—"}</td>
                  <td>{intake.reasonNote || "—"}</td>
                  <td>{intake.completed ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
