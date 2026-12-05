import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Providers",
  description: "Providers with calendars on this clinic desk. Choosing a name schedules a visit. It does not select a treatment.",
  alternates: { canonical: "/providers" },
};

export default async function ProvidersPage() {
  const providers = await prisma.provider.findMany({ orderBy: { name: "asc" } });
  return (
    <article className="wrap section">
      <p className="kicker">Providers</p>
      <h1>Calendars on this desk.</h1>
      <p className="lede">
        These are the clinicians the front desk can schedule. A specialty label is how the calendar is filed. It is not a suggestion that you should book that specialty for a symptom.
      </p>
      <div style={{ margin: "1rem 0" }}>
        <Disclaimer />
      </div>
      <div className="card-grid">
        {providers.map((provider) => (
          <article key={provider.id} className="card card-pad">
            <h2 style={{ fontSize: "1.5rem" }}>{provider.name}</h2>
            <p>{provider.specialty}</p>
            <p className="fine">{provider.active ? "Accepting scheduled visits" : "Calendar paused"}</p>
          </article>
        ))}
      </div>
      {providers.length === 0 ? <p>No providers are loaded yet.</p> : null}
      <p style={{ marginTop: "1.2rem" }}>
        <Link className="btn btn-primary" href="/register">
          Create a patient account to request a slot
        </Link>
      </p>
    </article>
  );
}
