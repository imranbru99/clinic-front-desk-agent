import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteReasonAction, saveReasonAction } from "@/server/desk-actions";

export default async function ReasonsPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "reasons.manage")) return <Forbidden action="managing visit reasons" />;
  const reasons = await prisma.visitReason.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { appointments: true } } },
  });
  return (
    <>
      <header className="page-intro">
        <h1>Visit reasons</h1>
        <p>The duration sets the end time. It is a scheduling length, not a clinical protocol.</p>
      </header>
      <ActionForm action={saveReasonAction} className="card card-pad form-grid" submitLabel="Add reason">
        <div className="split">
          <label className="field">
            Name
            <input className="input" name="name" required />
          </label>
          <label className="field">
            Minutes
            <input className="input" name="durationMin" type="number" min={5} max={240} required defaultValue={20} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" name="active" defaultChecked /> Active
        </label>
      </ActionForm>
      <div className="stack" style={{ marginTop: "1rem" }}>
        {reasons.map((reason) => (
          <div key={reason.id} className="card card-pad stack">
            <ActionForm action={saveReasonAction} className="form-grid" submitLabel="Save reason">
              <input type="hidden" name="id" value={reason.id} />
              <div className="split">
                <label className="field">
                  Name
                  <input className="input" name="name" defaultValue={reason.name} required />
                </label>
                <label className="field">
                  Minutes
                  <input className="input" name="durationMin" type="number" min={5} max={240} defaultValue={reason.durationMin} required />
                </label>
              </div>
              <label className="check">
                <input type="checkbox" name="active" defaultChecked={reason.active} /> Active
              </label>
              <p className="fine">{reason._count.appointments} visits use this reason.</p>
            </ActionForm>
            <ActionForm action={deleteReasonAction} submitLabel="Delete" submitClassName="btn btn-danger btn-small" confirmMessage="Delete this reason?">
              <input type="hidden" name="id" value={reason.id} />
            </ActionForm>
          </div>
        ))}
      </div>
    </>
  );
}
