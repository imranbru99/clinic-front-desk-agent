import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { money, parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Front desk scheduling and intake",
  description: site.description,
  alternates: { canonical: "/" },
};

async function loadHome() {
  try {
    const [providers, reasons, quotes, plans] = await Promise.all([
      prisma.provider.count({ where: { active: true } }),
      prisma.visitReason.count({ where: { active: true } }),
      prisma.testimonial.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
      prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
    ]);
    return { providers, reasons, quotes, plans };
  } catch {
    return { providers: 0, reasons: 0, quotes: [], plans: [] };
  }
}

export default async function HomePage() {
  const data = await loadHome();
  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="kicker">Clinic front desk</p>
          <h1>The day&apos;s schedule, without a paper pad.</h1>
          <p className="lede">
            Patients pick an open slot and finish a short intake checklist. Staff confirm the visit, move it, or mark arrived and no-show. The same provider cannot be booked twice for overlapping times.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/register">
              Book as a patient
            </Link>
            <Link className="btn" href="/providers">
              See providers
            </Link>
          </div>
          <div style={{ marginTop: "1.2rem" }}>
            <Disclaimer />
          </div>
        </div>
        <aside className="card card-pad stack" aria-label="Sample morning">
          <p className="kicker">Sample morning · not a live chart</p>
          <div className="visit-line">
            <span>8:00 · Return visit</span>
            <span className="badge badge-info">confirmed</span>
          </div>
          <div className="visit-line">
            <span>8:20 · New patient</span>
            <span className="badge badge-neutral">requested</span>
          </div>
          <div className="visit-line">
            <span>9:00 · Forms visit</span>
            <span className="badge badge-ok">arrived</span>
          </div>
          <p className="fine">A real day schedule is visible to staff after sign-in. Public pages do not list who is booked.</p>
        </aside>
      </section>
      <section className="wrap section">
        <div className="stat-row">
          <article className="card card-pad stat">
            <strong>{data.providers || "—"}</strong>
            <span className="fine">Active providers on the calendar</span>
          </article>
          <article className="card card-pad stat">
            <strong>{data.reasons || "—"}</strong>
            <span className="fine">Visit reasons with a set length</span>
          </article>
          <article className="card card-pad stat">
            <strong>24h</strong>
            <span className="fine">In-app reminder before a visit, when enabled</span>
          </article>
        </div>
      </section>
      <section className="wrap section">
        <h2>What the desk actually does</h2>
        <div className="card-grid">
          <article className="card card-pad">
            <h3>Open slots</h3>
            <p>Each reason has a duration. Booking checks that provider&apos;s other visits before the row is saved.</p>
          </article>
          <article className="card card-pad">
            <h3>Intake checklist</h3>
            <p>Last 4 of the member ID, a reason note, allergies, and medications. Stored as typed. Nothing is recommended from them.</p>
          </article>
          <article className="card card-pad">
            <h3>Front-desk status</h3>
            <p>Requested, confirmed, arrived, no-show, or cancelled. Cancelled visits free the slot.</p>
          </article>
        </div>
      </section>
      {data.quotes.length > 0 ? (
        <section className="wrap section">
          <h2>From office managers</h2>
          <div className="card-grid">
            {data.quotes.map((quote) => (
              <blockquote key={quote.id} className="card card-pad">
                <p className="quote">{quote.quote}</p>
                <p className="fine" style={{ marginTop: "0.8rem" }}>
                  {quote.name}, {quote.role}, {quote.company}
                </p>
              </blockquote>
            ))}
          </div>
        </section>
      ) : null}
      {data.plans.length > 0 ? (
        <section className="wrap section">
          <h2>Plans for the desk, not for care</h2>
          <div className="card-grid">
            {data.plans.map((plan) => (
              <article key={plan.id} className="card card-pad">
                <h3>{plan.name}</h3>
                <p className="price">
                  {money(plan.priceCents)}
                  <span className="fine"> / {plan.interval}</span>
                </p>
                <p className="fine">{plan.description}</p>
                <ul>
                  {parseFeatures(plan.features).slice(0, 3).map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p style={{ marginTop: "1rem" }}>
            <Link className="btn" href="/pricing">
              Compare plans
            </Link>
          </p>
        </section>
      ) : null}
    </>
  );
}
