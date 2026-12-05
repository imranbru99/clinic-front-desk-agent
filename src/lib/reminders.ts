import { audit } from "@/lib/audit";
import { REMINDER_CHANNEL } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { clinicZone, getFlag } from "@/lib/settings";
import { formatWhen } from "@/lib/time";

export async function sendDueReminders(actorId?: string | null) {
  const enabled = await getFlag("remindersEnabled", true);
  if (!enabled) return { sent: 0, disabled: true as const };
  const zone = await clinicZone();
  const due = await prisma.reminder.findMany({
    where: { status: "pending", channel: REMINDER_CHANNEL, sendAt: { lte: new Date() } },
    include: {
      appointment: { include: { provider: true, reason: true } },
    },
    orderBy: { sendAt: "asc" },
    take: 100,
  });
  let sent = 0;
  for (const reminder of due) {
    const visit = reminder.appointment;
    const notify = visit.status === "requested" || visit.status === "confirmed";
    const claimed = await prisma.$transaction(async (tx) => {
      const updated = await tx.reminder.updateMany({
        where: { id: reminder.id, status: "pending" },
        data: { status: "sent", sentAt: new Date() },
      });
      if (updated.count === 0 || !notify) return false;
      const when = formatWhen(visit.start, zone);
      await tx.notification.create({
        data: {
          userId: visit.patientId,
          title: "Upcoming visit",
          body: `Reminder: ${visit.reason.name} with ${visit.provider.name} on ${when} (${zone}). This is a calendar reminder from the front desk. It is not medical advice.`,
          href: `/app/visits/${visit.id}`,
        },
      });
      return true;
    });
    if (claimed) sent += 1;
  }
  await audit({
    actorId: actorId ?? null,
    action: "reminder.send_due",
    entity: "Reminder",
    meta: { sent },
  });
  return { sent, disabled: false as const };
}
