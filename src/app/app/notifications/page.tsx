import { NotificationList } from "@/components/notification-list";
import { requirePatient } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clinicZone } from "@/lib/settings";
import { formatWhen } from "@/lib/time";

export default async function PatientNotificationsPage() {
  const user = await requirePatient();
  const zone = await clinicZone();
  const items = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <>
      <header className="page-intro">
        <h1>Reminders</h1>
        <p>In-app notes about your calendar. A reminder is not a clinical message.</p>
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
