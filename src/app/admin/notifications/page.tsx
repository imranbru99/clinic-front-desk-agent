import { NotificationList } from "@/components/notification-list";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { clinicZone } from "@/lib/settings";
import { formatWhen } from "@/lib/time";

export default async function AdminNotificationsPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "notifications.read")) return <Forbidden action="reading notifications" />;
  const zone = await clinicZone();
  const items = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <>
      <header className="page-intro">
        <h1>Notifications</h1>
        <p>Desk alerts for this account, including new visit requests from patients.</p>
      </header>
      <NotificationList
        items={items.map((item) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          href: item.href,
          read: item.read,
          when: formatWhen(item.createdAt, zone),
        }))}
      />
    </>
  );
}
