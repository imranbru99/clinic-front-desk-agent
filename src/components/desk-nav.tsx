"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function DeskNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Desk">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} className="nav-link" aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function PatientNav() {
  const pathname = usePathname();
  const items = [
    { href: "/app", label: "Home" },
    { href: "/app/book", label: "Book" },
    { href: "/app/visits", label: "My visits" },
    { href: "/app/notifications", label: "Reminders" },
    { href: "/app/settings", label: "Profile" },
  ];
  return (
    <nav aria-label="Your visits">
      {items.map((item) => {
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : item.href === "/app/visits"
              ? pathname === "/app/visits" || pathname.startsWith("/app/visits/")
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} className="nav-link" aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
