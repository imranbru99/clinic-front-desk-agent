import Link from "next/link";
import { MobileNav } from "@/components/mobile-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { site } from "@/lib/site";
import { logoutAction } from "@/server/auth-actions";

const links = [
  { href: "/features", label: "Features" },
  { href: "/providers", label: "Providers" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="site-header">
      <div className="wrap header-bar">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>{site.shortName}</span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          {user ? (
            <>
              <Link className="btn btn-primary btn-small" href={homeFor(user.role.name)}>
                Open desk
              </Link>
              <form action={logoutAction}>
                <button className="btn btn-ghost btn-small" type="submit">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="btn btn-ghost btn-small" href="/login">
                Sign in
              </Link>
              <Link className="btn btn-primary btn-small" href="/register">
                Create account
              </Link>
            </>
          )}
          <MobileNav links={links} />
        </div>
      </div>
    </header>
  );
}
