import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { getFlags } from "@/lib/settings";
import { site } from "@/lib/site";

export async function SiteFooter() {
  let clinicName = "Northline Community Clinic";
  let phone = "(312) 555-0148";
  let email = "hello@clinicdesk.test";
  let hours = "Weekdays 8:00–17:00";
  try {
    const flags = await getFlags();
    clinicName = flags.clinicName;
    phone = flags.clinicPhone;
    email = flags.supportEmail;
    hours = flags.clinicHours;
  } catch {
    clinicName = "Northline Community Clinic";
  }
  return (
    <footer className="site-footer">
      <div className="wrap stack">
        <Disclaimer compact />
        <div className="footer-grid">
          <div>
            <strong>{site.name}</strong>
            <p className="fine">
              {clinicName}. {hours}. {phone}.
            </p>
            <p className="fine">{email}</p>
          </div>
          <div>
            <Link href="/features">Features</Link>
            <Link href="/providers">Providers</Link>
            <Link href="/pricing">Pricing</Link>
          </div>
          <div>
            <Link href="/about">About</Link>
            <Link href="/blog">Blog</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
