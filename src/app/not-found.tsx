import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <div className="marketing-bg">
      <SiteHeader />
      <main id="main" className="wrap section">
        <p className="kicker">404</p>
        <h1>That page is not on the front desk.</h1>
        <p className="lede">The link may be old, or the visit may belong to another account.</p>
        <p style={{ marginTop: "1rem" }}>
          <Link className="btn btn-primary" href="/">
            Back home
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
