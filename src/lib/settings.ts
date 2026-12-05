import { prisma } from "@/lib/prisma";
import { isTimeZone } from "@/lib/time";

export async function getSetting(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function getFlag(key: string, fallback = true) {
  const value = await getSetting(key, fallback ? "true" : "false");
  return value === "true" || value === "1";
}

export async function clinicZone() {
  const value = await getSetting("clinicTimezone", "America/Chicago");
  return isTimeZone(value) ? value : "America/Chicago";
}

export async function getFlags() {
  const [remindersEnabled, clinicTimezone, clinicName, supportEmail, productName, clinicPhone, clinicHours] =
    await Promise.all([
      getFlag("remindersEnabled", true),
      clinicZone(),
      getSetting("clinicName", "Northline Community Clinic"),
      getSetting("supportEmail", "hello@clinicdesk.test"),
      getSetting("productName", "Medical Clinic Front-Desk Agent"),
      getSetting("clinicPhone", "(312) 555-0148"),
      getSetting("clinicHours", "Weekdays 8:00–17:00"),
    ]);
  return { remindersEnabled, clinicTimezone, clinicName, supportEmail, productName, clinicPhone, clinicHours };
}

export async function saveSetting(key: string, value: string) {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}
