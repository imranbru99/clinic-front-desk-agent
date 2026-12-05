import type { Metadata } from "next";
import { Disclaimer } from "@/components/disclaimer";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Clinic Desk stores: account details, visit times, intake notes, and the last four digits of a member ID.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">Privacy</p>
      <h1>What this desk stores.</h1>
      <Disclaimer />
      <p>
        An account stores your name, email, a password hash, an optional phone number, and a timezone. A visit stores the provider, the reason, the start and end, and a status. Intake stores four digits from a member ID, plus the reason, allergy, and medication notes you typed, and whether you marked the checklist complete.
      </p>
      <p>
        There is no field for a full insurance member ID, a diagnosis code, a lab result, or a prescription. Do not put a full member ID into the notes. Staff can export the stored fields to CSV. Audit rows record who changed a visit or a setting. They do not copy the four digits.
      </p>
      <p>
        Reminders are in-app notifications on your account. This build does not send email or SMS. Contact messages from the public form are stored for the desk to read.
      </p>
      <p>
        The demo database is a local SQLite file. This project does not claim to be a certified medical-record system. Sign-in uses an httpOnly cookie. After too many failed passwords, sign-in pauses for that email.
      </p>
      <p>Questions about a record go to the contact page. Deleting an account is an administrator action, and it is blocked while visits are still attached. An administrator can disable the account instead.</p>
    </article>
  );
}
