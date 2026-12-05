import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { parseFeatures } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deletePlanAction, deleteTestimonialAction, savePlanAction, saveTestimonialAction } from "@/server/content-actions";

export default async function SitePage() {
  const user = await requireDesk();
  if (!hasPermission(user, "settings.manage")) return <Forbidden action="editing the public site" />;
  const [quotes, plans] = await Promise.all([
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Public site</h1>
        <p>Quotes and software plans. Keep quotes about desk operations, not clinical outcomes.</p>
      </header>
      <h2>Quotes</h2>
      <ActionForm action={saveTestimonialAction} className="card card-pad form-grid" submitLabel="Add quote">
        <div className="split">
          <label className="field">
            Name
            <input className="input" name="name" required />
          </label>
          <label className="field">
            Role
            <input className="input" name="role" required />
          </label>
          <label className="field">
            Organization
            <input className="input" name="company" required />
          </label>
          <label className="field">
            Sort
            <input className="input" name="sortOrder" type="number" defaultValue={quotes.length + 1} />
          </label>
        </div>
        <label className="field">
          Quote
          <textarea className="textarea" name="quote" required />
        </label>
        <label className="check">
          <input type="checkbox" name="published" defaultChecked /> Published
        </label>
      </ActionForm>
      <div className="stack" style={{ marginTop: "0.8rem" }}>
        {quotes.map((quote) => (
          <div key={quote.id} className="card card-pad stack">
            <ActionForm action={saveTestimonialAction} className="form-grid" submitLabel="Save quote">
              <input type="hidden" name="id" value={quote.id} />
              <div className="split">
                <label className="field">
                  Name
                  <input className="input" name="name" defaultValue={quote.name} required />
                </label>
                <label className="field">
                  Role
                  <input className="input" name="role" defaultValue={quote.role} required />
                </label>
                <label className="field">
                  Organization
                  <input className="input" name="company" defaultValue={quote.company} required />
                </label>
                <label className="field">
                  Sort
                  <input className="input" name="sortOrder" type="number" defaultValue={quote.sortOrder} />
                </label>
              </div>
              <label className="field">
                Quote
                <textarea className="textarea" name="quote" defaultValue={quote.quote} required />
              </label>
              <label className="check">
                <input type="checkbox" name="published" defaultChecked={quote.published} /> Published
              </label>
            </ActionForm>
            <ActionForm action={deleteTestimonialAction} submitLabel="Delete quote" submitClassName="btn btn-small btn-danger">
              <input type="hidden" name="id" value={quote.id} />
            </ActionForm>
          </div>
        ))}
      </div>
      <h2 style={{ marginTop: "1.4rem" }}>Plans</h2>
      <ActionForm action={savePlanAction} className="card card-pad form-grid" submitLabel="Add plan">
        <div className="split">
          <label className="field">
            Name
            <input className="input" name="name" required />
          </label>
          <label className="field">
            Price in cents
            <input className="input" name="priceCents" type="number" min={0} required />
          </label>
          <label className="field">
            Sort
            <input className="input" name="sortOrder" type="number" defaultValue={plans.length + 1} />
          </label>
        </div>
        <label className="field">
          Description
          <input className="input" name="description" required />
        </label>
        <label className="field">
          Features, one per line
          <textarea className="textarea" name="features" />
        </label>
        <label className="check">
          <input type="checkbox" name="highlighted" /> Highlight
        </label>
      </ActionForm>
      <div className="stack" style={{ marginTop: "0.8rem" }}>
        {plans.map((plan) => (
          <div key={plan.id} className="card card-pad stack">
            <ActionForm action={savePlanAction} className="form-grid" submitLabel="Save plan">
              <input type="hidden" name="id" value={plan.id} />
              <div className="split">
                <label className="field">
                  Name
                  <input className="input" name="name" defaultValue={plan.name} required />
                </label>
                <label className="field">
                  Price in cents
                  <input className="input" name="priceCents" type="number" defaultValue={plan.priceCents} required />
                </label>
                <label className="field">
                  Sort
                  <input className="input" name="sortOrder" type="number" defaultValue={plan.sortOrder} />
                </label>
              </div>
              <label className="field">
                Description
                <input className="input" name="description" defaultValue={plan.description} required />
              </label>
              <label className="field">
                Features, one per line
                <textarea className="textarea" name="features" defaultValue={parseFeatures(plan.features).join("\n")} />
              </label>
              <label className="check">
                <input type="checkbox" name="highlighted" defaultChecked={plan.highlighted} /> Highlight
              </label>
            </ActionForm>
            <ActionForm action={deletePlanAction} submitLabel="Delete plan" submitClassName="btn btn-small btn-danger">
              <input type="hidden" name="id" value={plan.id} />
            </ActionForm>
          </div>
        ))}
      </div>
    </>
  );
}
