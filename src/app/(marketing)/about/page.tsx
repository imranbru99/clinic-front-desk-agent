import type { Metadata } from "next";
import { Disclaimer } from "@/components/disclaimer";

export const metadata: Metadata = {
  title: "About",
  description: "Clinic Desk is scheduling and intake software for a clinic front desk. It is not a diagnostic or treatment system.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">About</p>
      <h1>A front desk, written down.</h1>
      <Disclaimer />
      <p>
        Medical Clinic Front-Desk Agent is the scheduling desk for a single clinic. Patients create an account, choose a provider and a visit reason, and request a slot that is still open. Staff confirm it, move it, or record that the person arrived or did not.
      </p>
      <p>
        Intake is a checklist the patient fills in: the last four digits of an insurance member ID, a short reason for the visit, an allergies note, and a medications note. Those notes stay as written. The software does not score them, suggest a workup, or tell anyone what to prescribe.
      </p>
      <p>
        The demo clinic in the seed data is Northline Community Clinic. Provider names and visit times are sample records so the day schedule is not empty. They are not a directory of real clinicians and they are not an endorsement of any specialty for a particular symptom.
      </p>
      <h2>Who it is for</h2>
      <p>Patients book and complete intake. Front-desk staff run the day. Administrators manage roles, users, settings, and the audit log. Staff cannot edit roles or delete user accounts.</p>
      <h2>What it refuses to be</h2>
      <p>
        There is no diagnosis field, no order entry, no drug interaction check, and no advice generated from the notes. If you need medical care, contact the clinic by phone or emergency services. This website will not tell you which.
      </p>
    </article>
  );
}
