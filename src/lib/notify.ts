import { prisma } from "@/lib/prisma";

export async function notifyStaff(input: { title: string; body: string; href: string }) {
  const staff = await prisma.user.findMany({
    where: { active: true, role: { name: { in: ["STAFF", "ADMIN"] } } },
    select: { id: true },
  });
  if (staff.length === 0) return;
  await prisma.notification.createMany({
    data: staff.map((person) => ({
      userId: person.id,
      title: input.title,
      body: input.body,
      href: input.href,
    })),
  });
}
