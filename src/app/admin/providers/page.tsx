import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteProviderAction, saveProviderAction } from "@/server/desk-actions";

export default async function ProvidersAdminPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "providers.manage")) return <Forbidden action="managing providers" />;
  const providers = await prisma.provider.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { appointments: true } } },
  });
  return (
    <>
      <header className="page-intro">
        <h1>Providers</h1>
        <p>A specialty is a calendar label. Deactivate a provider to stop new bookings without deleting history.</p>
      </header>
      <ActionForm action={saveProviderAction} className="card card-pad form-grid" submitLabel="Add provider">
        <div className="split">
          <label className="field">
            Name
            <input className="input" name="name" required />
          </label>
          <label className="field">
            Specialty
            <input className="input" name="specialty" required />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" name="active" defaultChecked /> Active
        </label>
      </ActionForm>
      <div className="stack" style={{ marginTop: "1rem" }}>
        {providers.map((provider) => (
          <div key={provider.id} className="card card-pad stack">
            <ActionForm action={saveProviderAction} className="form-grid" submitLabel="Save provider">
              <input type="hidden" name="id" value={provider.id} />
              <div className="split">
                <label className="field">
                  Name
                  <input className="input" name="name" defaultValue={provider.name} required />
                </label>
                <label className="field">
                  Specialty
                  <input className="input" name="specialty" defaultValue={provider.specialty} required />
                </label>
              </div>
              <label className="check">
                <input type="checkbox" name="active" defaultChecked={provider.active} /> Active
              </label>
              <p className="fine">{provider._count.appointments} visits on record.</p>
            </ActionForm>
            <ActionForm action={deleteProviderAction} submitLabel="Delete" submitClassName="btn btn-danger btn-small" confirmMessage="Delete this provider?">
              <input type="hidden" name="id" value={provider.id} />
            </ActionForm>
          </div>
        ))}
      </div>
    </>
  );
}
