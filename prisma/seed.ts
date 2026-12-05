import { statSync } from "node:fs";
import { loadEnv } from "../src/lib/load-env";
import { PERMISSIONS, STAFF_DENIED } from "../src/lib/permissions";
import { JOB_VISIT_REMINDER } from "../src/lib/constants";

loadEnv();

const ZONE = "America/Chicago";

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { hash } = await import("bcryptjs");
  const { bookAppointment, SlotTakenError } = await import("../src/lib/booking");
  const { addCalendarDays, todayInZone, zonedTimeToUtc } = await import("../src/lib/time");

  await prisma.job.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.intake.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.provider.deleteMany();
  await prisma.visitReason.deleteMany();

  const permissions = await Promise.all(
    PERMISSIONS.map(([key, description]) => prisma.permission.create({ data: { key, description } })),
  );
  const byKey = new Map(permissions.map((permission) => [permission.key, permission.id]));

  const adminRole = await prisma.role.create({
    data: {
      name: "ADMIN",
      description: "Full front-desk administration, including roles and account deletion.",
      system: true,
    },
  });
  const staffRole = await prisma.role.create({
    data: {
      name: "STAFF",
      description: "Front desk. Can run the schedule, but cannot edit roles or delete accounts.",
      system: true,
    },
  });
  const userRole = await prisma.role.create({
    data: {
      name: "USER",
      description: "Patient. Books visits and completes intake for their own account.",
      system: true,
    },
  });

  const staffKeys = PERMISSIONS.map(([key]) => key).filter((key) => !STAFF_DENIED.has(key));
  await prisma.rolePermission.createMany({
    data: [
      ...PERMISSIONS.map(([key]) => ({ roleId: adminRole.id, permissionId: byKey.get(key)! })),
      ...staffKeys.map((key) => ({ roleId: staffRole.id, permissionId: byKey.get(key)! })),
    ],
  });

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      name: "Morgan Hale",
      email: "admin@clinicdesk.test",
      passwordHash: adminHash,
      roleId: adminRole.id,
      phone: "(312) 555-0148",
      timezone: ZONE,
    },
  });
  const staff = await prisma.user.create({
    data: {
      name: "Riley Chen",
      email: "staff@clinicdesk.test",
      passwordHash: staffHash,
      roleId: staffRole.id,
      phone: "(312) 555-0172",
      timezone: ZONE,
    },
  });
  const avery = await prisma.user.create({
    data: {
      name: "Avery Patel",
      email: "user@clinicdesk.test",
      passwordHash: userHash,
      roleId: userRole.id,
      phone: "(312) 555-0194",
      timezone: ZONE,
    },
  });
  const jordan = await prisma.user.create({
    data: {
      name: "Jordan Lee",
      email: "jordan.lee@clinicdesk.test",
      passwordHash: userHash,
      roleId: userRole.id,
      phone: "(312) 555-0116",
      timezone: ZONE,
    },
  });
  const sam = await prisma.user.create({
    data: {
      name: "Sam Okonkwo",
      email: "sam.okonkwo@clinicdesk.test",
      passwordHash: userHash,
      roleId: userRole.id,
      phone: "(312) 555-0160",
      timezone: ZONE,
    },
  });
  const patients = [avery, jordan, sam];

  await prisma.setting.createMany({
    data: [
      { key: "remindersEnabled", value: "true" },
      { key: "clinicTimezone", value: ZONE },
      { key: "clinicName", value: "Northline Community Clinic" },
      { key: "supportEmail", value: "hello@clinicdesk.test" },
      { key: "productName", value: "Medical Clinic Front-Desk Agent" },
      { key: "clinicPhone", value: "(312) 555-0148" },
      { key: "clinicHours", value: "Weekdays 8:00–17:00" },
    ],
  });

  const providerRows = await Promise.all(
    [
      ["Dr. Amira Hassan", "Family medicine"],
      ["Dr. Luis Ortega", "Internal medicine"],
      ["Dr. Priya Shah", "Dermatology"],
      ["Dr. Elena Cho", "Orthopedics"],
    ].map(([name, specialty]) => prisma.provider.create({ data: { name, specialty, active: true } })),
  );

  const reasonRows = await Promise.all(
    [
      ["New patient visit", 40],
      ["Return visit", 20],
      ["Annual wellness visit", 40],
      ["Insurance and referral visit", 30],
      ["Forms and records visit", 15],
    ].map(([name, durationMin]) =>
      prisma.visitReason.create({ data: { name: String(name), durationMin: Number(durationMin), active: true } }),
    ),
  );
  const reasonByName = new Map(reasonRows.map((reason) => [reason.name, reason]));

  const patterns: { h: number; m: number; reason: string }[][] = [
    [
      { h: 9, m: 0, reason: "Return visit" },
      { h: 11, m: 0, reason: "New patient visit" },
      { h: 14, m: 0, reason: "Insurance and referral visit" },
    ],
    [
      { h: 9, m: 20, reason: "Forms and records visit" },
      { h: 11, m: 20, reason: "Annual wellness visit" },
      { h: 14, m: 20, reason: "Return visit" },
    ],
    [
      { h: 9, m: 40, reason: "Return visit" },
      { h: 11, m: 40, reason: "New patient visit" },
      { h: 14, m: 40, reason: "Insurance and referral visit" },
    ],
    [
      { h: 10, m: 0, reason: "Forms and records visit" },
      { h: 12, m: 0, reason: "Annual wellness visit" },
      { h: 15, m: 0, reason: "Return visit" },
    ],
  ];

  const today = todayInZone(ZONE);
  const busy = new Map<string, { start: Date; end: Date }[]>();
  const planned: {
    patientId: string;
    providerId: string;
    reasonId: string;
    start: Date;
  }[] = [];

  for (let day = 0; day < 7; day += 1) {
    const date = addCalendarDays(today, day);
    providerRows.forEach((provider, providerIndex) => {
      for (const slot of patterns[providerIndex] ?? []) {
        const reason = reasonByName.get(slot.reason);
        if (!reason) throw new Error(`Missing reason ${slot.reason}`);
        const hh = String(slot.h).padStart(2, "0");
        const mm = String(slot.m).padStart(2, "0");
        const start = zonedTimeToUtc(`${date}T${hh}:${mm}`, ZONE);
        if (!start) throw new Error(`Could not place ${date} ${hh}:${mm}`);
        const end = new Date(start.getTime() + reason.durationMin * 60_000);
        const patient = patients.find((candidate) => {
          const rows = busy.get(candidate.id) ?? [];
          return !rows.some((row) => row.start < end && start < row.end);
        });
        if (!patient) throw new Error(`No free patient for ${date} ${hh}:${mm}`);
        const rows = busy.get(patient.id) ?? [];
        rows.push({ start, end });
        busy.set(patient.id, rows);
        planned.push({ patientId: patient.id, providerId: provider.id, reasonId: reason.id, start });
      }
    });
  }

  planned.sort((a, b) => a.start.getTime() - b.start.getTime());
  for (const visit of planned) {
    await bookAppointment({
      ...visit,
      actorId: staff.id,
      allowPast: true,
      status: "requested",
    });
  }

  const now = new Date();
  const all = await prisma.appointment.findMany({ orderBy: { start: "asc" } });
  let index = 0;
  for (const visit of all) {
    index += 1;
    let status = "requested";
    if (visit.end < now) status = index % 7 === 0 ? "no-show" : "arrived";
    else if (visit.start.getTime() < now.getTime() + 36 * 60 * 60 * 1000) status = "confirmed";
    else if (index % 11 === 0) status = "cancelled";
    if (status !== visit.status) {
      await prisma.appointment.update({ where: { id: visit.id }, data: { status } });
    }
  }

  const noShows = await prisma.appointment.count({ where: { status: "no-show" } });
  if (noShows === 0) {
    const past = await prisma.appointment.findFirst({ where: { end: { lt: now } }, orderBy: { start: "asc" } });
    if (past) await prisma.appointment.update({ where: { id: past.id }, data: { status: "no-show" } });
  }

  const cancelled = await prisma.appointment.findMany({ where: { status: "cancelled" }, select: { id: true } });
  for (const visit of cancelled) {
    await prisma.reminder.deleteMany({ where: { appointmentId: visit.id, status: "pending" } });
    await prisma.job.updateMany({
      where: {
        type: JOB_VISIT_REMINDER,
        status: "pending",
        payload: { contains: `"appointmentId":"${visit.id}"` },
      },
      data: { status: "cancelled", finishedAt: now, lastError: "Appointment cancelled." },
    });
  }

  const pastIds = (
    await prisma.appointment.findMany({
      where: { end: { lt: now }, status: { not: "cancelled" } },
      select: { id: true },
    })
  ).map((visit) => visit.id);
  if (pastIds.length > 0) {
    await prisma.reminder.updateMany({
      where: { appointmentId: { in: pastIds }, status: "pending" },
      data: { status: "sent", sentAt: now },
    });
    for (const id of pastIds) {
      await prisma.job.updateMany({
        where: {
          type: JOB_VISIT_REMINDER,
          status: "pending",
          payload: { contains: `"appointmentId":"${id}"` },
        },
        data: { status: "completed", finishedAt: now, lastError: null },
      });
    }
  }

  const finished = await prisma.appointment.findMany({
    where: { status: { in: ["arrived", "no-show"] } },
    include: { reason: true },
  });
  let note = 0;
  for (const visit of finished) {
    note += 1;
    await prisma.intake.update({
      where: { appointmentId: visit.id },
      data: {
        memberIdLast4: String(1000 + ((note * 37) % 9000)).padStart(4, "0"),
        reasonNote: `Patient scheduled a ${visit.reason.name.toLowerCase()} and typed this reason at the desk.`,
        allergyNote: note % 4 === 0 ? "Patient wrote: none listed." : "Patient wrote: pollen.",
        medicationNote: note % 3 === 0 ? "Patient wrote: none listed." : "Patient wrote: a daily multivitamin.",
        completed: true,
      },
    });
  }

  const upcoming = await prisma.appointment.findFirst({
    where: {
      patientId: avery.id,
      start: { gt: now },
      status: { in: ["requested", "confirmed"] },
    },
    orderBy: { start: "asc" },
    include: { provider: true, reason: true },
  });
  if (upcoming) {
    await prisma.intake.update({
      where: { appointmentId: upcoming.id },
      data: { memberIdLast4: "", reasonNote: "", allergyNote: "", medicationNote: "", completed: false },
    });
    await prisma.notification.create({
      data: {
        userId: avery.id,
        title: "Visit on the calendar",
        body: `${upcoming.reason.name} with ${upcoming.provider.name} is on your schedule. This note is not medical advice.`,
        href: `/app/visits/${upcoming.id}`,
      },
    });
  }

  const sample = await prisma.appointment.findFirst({
    where: { status: { not: "cancelled" } },
    orderBy: { start: "asc" },
  });
  if (!sample) throw new Error("Seed produced no visits to test.");
  const before = await prisma.appointment.count();
  try {
    await bookAppointment({
      patientId: sample.patientId,
      providerId: sample.providerId,
      reasonId: sample.reasonId,
      start: sample.start,
      actorId: admin.id,
      allowPast: true,
    });
    throw new Error("Overlap check failed open: a second visit was saved on top of an existing one.");
  } catch (error) {
    if (!(error instanceof SlotTakenError)) throw error;
  }
  const after = await prisma.appointment.count();
  if (after !== before) throw new Error("Overlap check wrote a row.");

  await prisma.blogPost.createMany({
    data: [
      {
        slug: "what-the-front-desk-records",
        title: "What the front desk writes down, and what it does not",
        excerpt: "Intake at Northline is a checklist: last four of a member ID, a reason note, allergies, and medications. The desk does not turn those notes into advice.",
        published: true,
        publishedAt: new Date(),
        content: [
          "A busy window does not need another system that tries to interpret symptoms. The front desk needs a calendar that will not double-book Dr. Hassan, and a short form the patient can finish before they reach the chair.",
          "Clinic Desk stores four digits from the insurance member ID. The rest of the number never has a field. If someone pastes a longer value, the form rejects it and asks for the last four only. Staff still confirm coverage the way the clinic already does, outside this app.",
          "The reason, allergy, and medication boxes are notes the patient typed. They are saved as written. Nothing in the product reads those sentences and suggests a test, a referral, or a change in medication. That is deliberate. A scheduling record is not a clinical decision.",
          "Statuses stay operational: requested, confirmed, arrived, no-show, cancelled. A no-show means the person was not in the waiting room when the slot ended. It is not a judgment about their health. Cancelling the visit releases the time so the overlap check will allow someone else.",
          "Office managers who want a diagnosis code, an order, or a prescribing tool should not look for it here. Those workflows belong in the record system the clinicians already use. This desk hands them a time, a name, and the notes the patient agreed to leave.",
        ].join("\n\n"),
      },
      {
        slug: "in-app-visit-reminders",
        title: "Visit reminders that stay inside the clinic app",
        excerpt: "A reminder is an in-app note 24 hours before a visit. It tells the patient when to arrive. It does not tell them what the visit will decide.",
        published: true,
        publishedAt: new Date(),
        content: [
          "Northline turned reminders on with a setting named remindersEnabled. When a visit is booked and the flag is true, the desk writes a Reminder row for 24 hours before the start and queues a VISIT_REMINDER job for that same moment.",
          "The job does not call an email provider or a phone gateway. Running npm run jobs, or pressing Mark due reminders sent, finds reminders whose send time has passed and whose visit is still requested or confirmed. It marks them sent and adds an in-app notification. The text names the provider, the reason, and the time. It says the note is not medical advice.",
          "If the flag is off, new visits do not get a reminder row, and the sender refuses to mark anything sent. Pending rows wait until an administrator turns the flag back on. Cancelling a visit deletes its pending reminder so a person is not nudged about a slot they gave up.",
          "Moving a visit recalculates the send time. The overlap check runs again before the new start is stored, so a reminder never points at a time the provider does not actually have.",
          "Staff can enqueue a VISIT_REMINDER job from the Jobs page when they want the queue to catch up. The same page lists attempts and errors. That is the whole delivery system: a table, a command, and a button.",
        ].join("\n\n"),
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        name: "Dana Brooks",
        role: "Office manager",
        company: "Northline Community Clinic",
        quote: "We stopped keeping the afternoon on a paper pad. Confirmations and no-shows are visible before the first person reaches the window.",
        sortOrder: 1,
      },
      {
        name: "Chris Adelayo",
        role: "Front desk lead",
        company: "Harbor Street Practice",
        quote: "Intake asks for the last four digits of the member ID and nothing more. That matches how our window already works.",
        sortOrder: 2,
      },
      {
        name: "Megan Ruiz",
        role: "Practice administrator",
        company: "Lakeside Adult Medicine",
        quote: "Reminders stay in the app. We are not sending clinical advice, just a note that a visit is on the calendar.",
        sortOrder: 3,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Front desk",
        priceCents: 4900,
        interval: "month",
        description: "One site, a handful of providers, and the intake checklist.",
        features: JSON.stringify([
          "Up to 3 provider calendars",
          "Overlap-safe booking",
          "Intake with member ID last 4",
          "Patient visit list",
        ]),
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Clinic",
        priceCents: 14900,
        interval: "month",
        description: "The day schedule, in-app reminders, and a CSV of the week.",
        features: JSON.stringify([
          "Unlimited providers in one clinic",
          "Reminders 24 hours before",
          "Arrived and no-show tracking",
          "CSV export and audit log",
        ]),
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Group",
        priceCents: 39900,
        interval: "month",
        description: "Role control for a larger staff. This build still runs one clinic timezone.",
        features: JSON.stringify([
          "Custom roles and permissions",
          "Staff blocked from deleting users",
          "Job queue for reminders",
          "Blog, contact inbox, and site copy",
        ]),
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Priya Nandakumar",
      email: "priya.nandakumar@harborstreet.test",
      company: "Harbor Street Practice",
      subject: "Two providers sharing one afternoon",
      body: "We are comparing desks for a two-provider office. I want to know whether the overlap check is per provider, and whether patients only enter the last four digits of a member ID. We do not need the software to suggest visits.",
    },
  });

  const mark = statSync("public/mark.svg");
  await prisma.mediaAsset.create({
    data: {
      filename: "mark.svg",
      mimeType: "image/svg+xml",
      url: "/mark.svg",
      size: mark.size,
      uploadedById: admin.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "seed.complete",
      entity: "Setting",
      meta: JSON.stringify({ visits: after, remindersEnabled: true }),
    },
  });

  const due = await prisma.reminder.count({ where: { status: "pending", sendAt: { lte: new Date() } } });
  const visits = await prisma.appointment.count();
  console.log(`Seeded ${visits} visits. Overlap check rejected a double-book. ${due} reminder(s) are already due.`);
  console.log("Logins: admin@clinicdesk.test, staff@clinicdesk.test, user@clinicdesk.test");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.stack ?? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const { prisma } = await import("../src/lib/prisma");
    await prisma.$disconnect();
  });
