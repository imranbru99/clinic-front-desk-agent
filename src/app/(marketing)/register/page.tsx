import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Disclaimer } from "@/components/disclaimer";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { registerAction } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Create a patient account",
  description: "Register to request a clinic visit and complete an intake checklist.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role.name));
  return (
    <article className="wrap section" style={{ maxWidth: "34rem" }}>
      <p className="kicker">Register</p>
      <h1>Create a patient account.</h1>
      <p className="fine">This account can request visits. It cannot see other patients or the staff desk.</p>
      <div style={{ margin: "0.8rem 0" }}>
        <Disclaimer compact />
      </div>
      <ActionForm action={registerAction} className="card card-pad form-grid" submitLabel="Create account" pendingLabel="Creating…">
        <div className="honeypot" aria-hidden="true">
          <label>
            Company website
            <input name="company_website" tabIndex={-1} autoComplete="off" />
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
          Password
          <input className="input" name="password" type="password" required autoComplete="new-password" />
          <span className="hint">At least 8 characters, with a letter and a number.</span>
        </label>
        <label className="field">
          Confirm password
          <input className="input" name="confirm" type="password" required autoComplete="new-password" />
        </label>
      </ActionForm>
      <p className="fine" style={{ marginTop: "0.8rem" }}>
        Already registered? <Link href="/login">Sign in</Link>.
      </p>
    </article>
  );
}
