import type { Metadata } from "next";
import Link from "next/link";
import { PatientNav } from "@/components/desk-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { requirePatient } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";
import { logoutAction } from "@/server/auth-actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your visits",
  robots: { index: false, follow: false },
};

export default async function PatientLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePatient();
  const unread = await prisma.notification.count({ where: { userId: user.id, read: false } });
  return (
    <div className="desk-shell">
      <aside className="side">
        <Link href="/" className="brand" style={{ marginBottom: "0.8rem" }}>
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>{site.shortName}</span>
        </Link>
        <PatientNav />
      </aside>
      <div className="desk-main wrap-wide">
        <div className="desk-top">
          <p>
            <strong>{user.name}</strong>
            <span className="fine"> · {user.email}</span>
            {unread > 0 ? (
              <Link href="/app/notifications" className="badge badge-warn" style={{ marginLeft: "0.5rem" }}>
                {unread} unread
              </Link>
            ) : null}
          </p>
          <div className="header-actions">
            <ThemeToggle />
            <form action={logoutAction}>
              <button className="btn btn-ghost btn-small" type="submit">
                Log out
              </button>
            </form>
          </div>
        </div>
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
