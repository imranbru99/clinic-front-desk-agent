import type { Metadata } from "next";
import { Disclaimer } from "@/components/disclaimer";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using Clinic Desk as scheduling and intake software. It does not provide medical advice.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">Terms</p>
      <h1>Use of the desk.</h1>
      <Disclaimer />
      <p>
        Clinic Desk is scheduling and intake software. Booking a slot requests time on a calendar. It does not create a clinician-patient relationship by itself, and it does not mean a visit is medically appropriate. Confirmation is a staff action.
      </p>
      <p>
        You agree not to submit another person&apos;s full insurance number, and not to use the notes to ask the software for a diagnosis or a medication change. The software will not answer those requests because it has no such feature.
      </p>
      <p>
        Staff may cancel, move, or close a visit. A no-show is a scheduling status, not a clinical finding. Cancelled visits release the time so someone else can book it.
      </p>
      <p>
        Demo accounts shipped with the seed are for local evaluation. Change the JWT secret and the passwords before any shared deployment. Pricing pages describe the software package. They are not a bill for care, and this build does not take payment.
      </p>
      <p>The operators of a real clinic remain responsible for how they use exported files and who they grant staff access.</p>
    </article>
  );
}
