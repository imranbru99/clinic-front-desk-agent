import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatWhen } from "@/lib/time";
import { clinicZone } from "@/lib/settings";

export default async function AuditPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "audit.read")) return <Forbidden action="reading the audit log" />;
  const zone = await clinicZone();
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { email: true } } },
  });
  return (
    <>
      <header className="page-intro">
        <h1>Audit</h1>
        <p>Sign-ins, overlap rejections, visit changes, and reminder sends. Intake digits are not copied into the log.</p>
      </header>
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Meta</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{formatWhen(row.createdAt, zone)}</td>
                  <td>{row.actor?.email ?? "—"}</td>
                  <td>{row.action}</td>
                  <td>
                    {row.entity}
                    {row.entityId ? <div className="fine">{row.entityId}</div> : null}
                  </td>
                  <td className="fine">{row.meta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
