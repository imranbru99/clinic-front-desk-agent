import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { money, parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Software plans for a clinic front desk. Prices are for the scheduling product, not for medical services.",
  alternates: { canonical: "/pricing" },
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <article className="wrap section">
      <p className="kicker">Pricing</p>
      <h1>Plans for the software.</h1>
      <p className="lede">These prices are for Clinic Desk. They are not fees for a visit, a test, or a treatment. There is no card checkout in this build.</p>
      <div style={{ margin: "1rem 0" }}>
        <Disclaimer compact />
      </div>
      <div className="card-grid">
        {plans.map((plan) => (
          <article key={plan.id} className={`card card-pad ${plan.highlighted ? "plan-hot" : ""}`}>
            <h2>{plan.name}</h2>
            <p className="price">
              {money(plan.priceCents)}
              <span className="fine"> / {plan.interval}</span>
            </p>
            <p>{plan.description}</p>
            <ul>
              {parseFeatures(plan.features).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p style={{ marginTop: "1.2rem" }}>
        <Link className="btn btn-primary" href="/contact">
          Ask about a desk
        </Link>
      </p>
    </article>
  );
}
