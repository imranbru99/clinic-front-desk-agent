import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Disclaimer } from "@/components/disclaimer";
import { getFlags } from "@/lib/settings";
import { contactAction } from "@/server/content-actions";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write the clinic front desk about scheduling software. This form is not for urgent symptoms.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const flags = await getFlags();
  return (
    <article className="wrap section" style={{ maxWidth: "40rem" }}>
      <p className="kicker">Contact</p>
      <h1>Write the desk.</h1>
      <p className="lede">
        {flags.clinicName} reads messages at {flags.supportEmail} and {flags.clinicPhone}. Use the phone for a same-day schedule change. Do not use this form to describe an emergency.
      </p>
      <div style={{ margin: "1rem 0" }}>
        <Disclaimer compact />
      </div>
      <ActionForm action={contactAction} className="card card-pad form-grid" submitLabel="Send message" pendingLabel="Sending…">
        <div className="honeypot" aria-hidden="true">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <label className="field">
          Name
          <input className="input" name="name" required autoComplete="name" />
        </label>
        <label className="field">
          Email
          <input className="input" name="email" type="email" required autoComplete="email" />
        </label>
        <label className="field">
          Organization
          <input className="input" name="company" autoComplete="organization" />
        </label>
        <label className="field">
          Subject
          <input className="input" name="subject" required />
        </label>
        <label className="field">
          Message
          <textarea className="textarea" name="body" required />
        </label>
      </ActionForm>
    </article>
  );
}
