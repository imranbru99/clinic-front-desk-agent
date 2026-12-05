import type { Metadata } from "next";
import Link from "next/link";
import { DeskNav } from "@/components/desk-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireDesk } from "@/lib/auth";
import { hasPermission, type PermissionKey } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";
import { logoutAction } from "@/server/auth-actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Front desk",
  robots: { index: false, follow: false },
};

const links: { href: string; label: string; perm: PermissionKey | null }[] = [
  { href: "/admin", label: "Overview", perm: null },
  { href: "/admin/schedule", label: "Day schedule", perm: "appointments.read" },
  { href: "/admin/appointments", label: "Visits", perm: "appointments.read" },
  { href: "/admin/providers", label: "Providers", perm: "providers.manage" },
  { href: "/admin/reasons", label: "Reasons", perm: "reasons.manage" },
  { href: "/admin/intakes", label: "Intakes", perm: "intakes.read" },
  { href: "/admin/users", label: "Users", perm: "users.read" },
  { href: "/admin/roles", label: "Roles", perm: "roles.manage" },
  { href: "/admin/audit", label: "Audit", perm: "audit.read" },
  { href: "/admin/jobs", label: "Jobs", perm: "jobs.manage" },
  { href: "/admin/settings", label: "Settings", perm: "settings.manage" },
  { href: "/admin/blog", label: "Blog", perm: "blog.manage" },
  { href: "/admin/messages", label: "Messages", perm: "messages.read" },
  { href: "/admin/media", label: "Media", perm: "media.manage" },
  { href: "/admin/site", label: "Site", perm: "settings.manage" },
  { href: "/admin/notifications", label: "Notifications", perm: "notifications.read" },
  { href: "/admin/export", label: "Export", perm: "export.csv" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireDesk();
  const unread = await prisma.notification.count({ where: { userId: user.id, read: false } });
  const items = links.filter((link) => !link.perm || hasPermission(user, link.perm));
  return (
    <div className="desk-shell">
      <aside className="side">
        <Link href="/" className="brand" style={{ marginBottom: "0.8rem" }}>
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>{site.shortName}</span>
        </Link>
        <DeskNav items={items} />
      </aside>
      <div className="desk-main wrap-wide">
        <div className="desk-top">
          <p>
            <strong>{user.name}</strong>
            <span className="fine"> · {user.role.name}</span>
          </p>
          <div className="header-actions">
            <Link className="btn btn-small" href="/admin/notifications">
              Notifications{unread > 0 ? ` (${unread})` : ""}
            </Link>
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
