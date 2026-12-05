import type { Metadata } from "next";
import { Disclaimer } from "@/components/disclaimer";

export const metadata: Metadata = {
  title: "Features",
  description: "Overlap-safe booking, intake last-4, in-app reminders, day schedule, roles, audit, and CSV export.",
  alternates: { canonical: "/features" },
};

const features = [
  ["Overlap check", "Saving a visit locks that provider row, then rejects any non-cancelled visit that overlaps the new start and end. The same patient cannot hold two overlapping visits either."],
  ["Visit reasons", "Each reason has a name and a length in minutes. The end time is computed from that length. Staff can retire a reason without erasing old visits."],
  ["Intake checklist", "Member ID last 4, reason note, allergy note, medication note, and a completed flag. Full member IDs are not a field."],
  ["Statuses", "Requested, confirmed, arrived, no-show, and cancelled. Cancelling removes a pending reminder and frees the slot."],
  ["Reminders", "When the remindersEnabled flag is on, a pending in-app reminder is stored for 24 hours before the start, plus a VISIT_REMINDER job. The job runner and a desk button mark due reminders sent and write a notification."],
  ["Day schedule", "Staff see one clinic day, grouped by provider, in the clinic timezone."],
  ["Charts", "Appointments by status, including a no-show count, on the desk overview."],
  ["Permissions", "Roles and permissions live in the database. The STAFF role cannot receive user deletion or role editing."],
  ["Audit and jobs", "Sign-ins, booking rejections, status changes, and reminder sends are logged. Jobs sit in a Job table and run with npm run jobs."],
  ["Export", "Staff with export permission can download visits as CSV, including only the last 4 stored for the member ID."],
];

export default function FeaturesPage() {
  return (
    <article className="wrap section">
      <p className="kicker">Features</p>
      <h1>The pieces of a front desk.</h1>
      <p className="lede">Everything here is scheduling, intake storage, or desk operations.</p>
      <div style={{ margin: "1rem 0" }}>
        <Disclaimer compact />
      </div>
      <div className="card-grid">
        {features.map(([title, body]) => (
          <article key={title} className="card card-pad">
            <h2 style={{ fontSize: "1.4rem" }}>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </div>
    </article>
  );
}
