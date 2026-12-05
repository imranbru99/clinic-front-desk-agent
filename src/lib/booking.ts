import type { Prisma } from "@prisma/client";
import { audit } from "@/lib/audit";
import {
  BOOK_HORIZON_MS,
  BOOK_LEAD_MS,
  CLINIC_CLOSE_MIN,
  CLINIC_OPEN_MIN,
  JOB_VISIT_REMINDER,
  REMINDER_CHANNEL,
  REMINDER_LEAD_MS,
  SLOT_STEP_MIN,
  type AppointmentStatus,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/settings";
import { toDateTimeLocal, zonedTimeToUtc } from "@/lib/time";

type Tx = Prisma.TransactionClient;

export class SlotTakenError extends Error {
  constructor(message = "That time overlaps another visit.") {
    super(message);
    this.name = "SlotTakenError";
  }
}

export class RemindersDisabledError extends Error {
  constructor() {
    super("remindersEnabled is off.");
    this.name = "RemindersDisabledError";
  }
}

function rangesOverlap(start: Date, end: Date, otherStart: Date, otherEnd: Date) {
  return start < otherEnd && otherStart < end;
}

async function assertFree(tx: Tx, input: { providerId: string; patientId: string; start: Date; end: Date; excludeId?: string }) {
  const shared = {
    status: { not: "cancelled" },
    start: { lt: input.end },
    end: { gt: input.start },
    ...(input.excludeId ? { id: { not: input.excludeId } } : {}),
  };
  const providerClash = await tx.appointment.findFirst({
    where: { ...shared, providerId: input.providerId },
    select: { id: true },
  });
  if (providerClash) {
    throw new SlotTakenError("That provider already has a visit in this time range.");
  }
  const patientClash = await tx.appointment.findFirst({
    where: { ...shared, patientId: input.patientId },
    select: { id: true },
  });
  if (patientClash) {
    throw new SlotTakenError("That patient already has a visit in this time range.");
  }
}

function assertWindow(start: Date, options: { allowPast?: boolean }) {
  const now = Date.now();
  if (!options.allowPast && start.getTime() < now + BOOK_LEAD_MS) {
    throw new Error("Choose a start time at least 5 minutes from now.");
  }
  if (start.getTime() > now + BOOK_HORIZON_MS) {
    throw new Error("Book within the next 180 days.");
  }
}

function assertGrid(start: Date, durationMin: number, timeZone: string) {
  const local = toDateTimeLocal(start, timeZone);
  const match = /T(\d{2}):(\d{2})$/.exec(local);
  if (!match) throw new Error("Choose one of the listed slots.");
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  if (minutes < CLINIC_OPEN_MIN || minutes + durationMin > CLINIC_CLOSE_MIN) {
    throw new Error("That slot is outside clinic hours (8:00–17:00).");
  }
  if ((minutes - CLINIC_OPEN_MIN) % SLOT_STEP_MIN !== 0) {
    throw new Error("Choose one of the listed slots.");
  }
}

async function lockProvider(tx: Tx, providerId: string) {
  const locked = await tx.provider.update({
    where: { id: providerId },
    data: { bookingSeq: { increment: 1 } },
  });
  return locked;
}

async function queueReminder(tx: Tx, appointmentId: string, start: Date) {
  const sendAt = new Date(start.getTime() - REMINDER_LEAD_MS);
  const reminder = await tx.reminder.create({
    data: {
      appointmentId,
      sendAt,
      channel: REMINDER_CHANNEL,
      status: "pending",
    },
  });
  await tx.job.create({
    data: {
      type: JOB_VISIT_REMINDER,
      payload: JSON.stringify({ appointmentId, reminderId: reminder.id }),
      status: "pending",
      runAt: sendAt,
    },
  });
}

async function clearPendingReminder(tx: Tx, appointmentId: string, reason: string) {
  await tx.reminder.deleteMany({ where: { appointmentId, status: "pending" } });
  await tx.job.updateMany({
    where: {
      type: JOB_VISIT_REMINDER,
      status: "pending",
      payload: { contains: `"appointmentId":"${appointmentId}"` },
    },
    data: { status: "cancelled", finishedAt: new Date(), lastError: reason },
  });
}

export async function bookAppointment(input: {
  patientId: string;
  providerId: string;
  reasonId: string;
  start: Date;
  status?: AppointmentStatus;
  actorId?: string | null;
  allowPast?: boolean;
  enforceGrid?: boolean;
}) {
  assertWindow(input.start, { allowPast: input.allowPast });
  const flags = await getFlags();
  try {
    const appointment = await prisma.$transaction(async (tx) => {
      const patient = await tx.user.findUnique({ where: { id: input.patientId }, include: { role: true } });
      if (!patient || !patient.active || patient.role.name !== "USER") {
        throw new Error("Choose an active patient account.");
      }
      const provider = await lockProvider(tx, input.providerId);
      if (!provider.active) throw new Error("That provider is not accepting visits.");
      const reason = await tx.visitReason.findUnique({ where: { id: input.reasonId } });
      if (!reason || !reason.active) throw new Error("Choose an active visit reason.");
      if (input.enforceGrid) assertGrid(input.start, reason.durationMin, flags.clinicTimezone);
      const end = new Date(input.start.getTime() + reason.durationMin * 60_000);
      if (!(end > input.start)) throw new Error("Visit length is invalid.");
      await assertFree(tx, {
        providerId: provider.id,
        patientId: patient.id,
        start: input.start,
        end,
      });
      const created = await tx.appointment.create({
        data: {
          patientId: patient.id,
          providerId: provider.id,
          reasonId: reason.id,
          start: input.start,
          end,
          status: input.status ?? "requested",
          intake: { create: {} },
        },
      });
      if (flags.remindersEnabled && created.status !== "cancelled") {
        await queueReminder(tx, created.id, created.start);
      }
      return created;
    });
    await audit({
      actorId: input.actorId,
      action: "appointment.create",
      entity: "Appointment",
      entityId: appointment.id,
      meta: { status: appointment.status, providerId: appointment.providerId },
    });
    return appointment;
  } catch (error) {
    if (error instanceof SlotTakenError) {
      await audit({
        actorId: input.actorId,
        action: "appointment.overlap_rejected",
        entity: "Provider",
        entityId: input.providerId,
        meta: { start: input.start.toISOString() },
      });
    }
    throw error;
  }
}

export async function rescheduleAppointment(input: {
  appointmentId: string;
  start: Date;
  actorId?: string | null;
  allowPast?: boolean;
  enforceGrid?: boolean;
}) {
  assertWindow(input.start, { allowPast: input.allowPast });
  const flags = await getFlags();
  try {
    const appointment = await prisma.$transaction(async (tx) => {
      const current = await tx.appointment.findUnique({
        where: { id: input.appointmentId },
        include: { reason: true },
      });
      if (!current) throw new Error("Visit not found.");
      if (current.status === "cancelled") {
        throw new Error("Cancelled visits stay cancelled. Book a new slot instead.");
      }
      if (!current.reason.active && input.enforceGrid) {
        throw new Error("That visit reason is no longer offered.");
      }
      const provider = await lockProvider(tx, current.providerId);
      if (!provider.active) throw new Error("That provider is not accepting visits.");
      if (input.enforceGrid) assertGrid(input.start, current.reason.durationMin, flags.clinicTimezone);
      const end = new Date(input.start.getTime() + current.reason.durationMin * 60_000);
      await assertFree(tx, {
        providerId: current.providerId,
        patientId: current.patientId,
        start: input.start,
        end,
        excludeId: current.id,
      });
      const updated = await tx.appointment.update({
        where: { id: current.id },
        data: { start: input.start, end },
      });
      if (flags.remindersEnabled) {
        const sendAt = new Date(input.start.getTime() - REMINDER_LEAD_MS);
        const pending = await tx.reminder.findFirst({
          where: { appointmentId: current.id, status: "pending" },
        });
        if (pending) {
          await tx.reminder.update({ where: { id: pending.id }, data: { sendAt } });
          await tx.job.updateMany({
            where: {
              type: JOB_VISIT_REMINDER,
              status: "pending",
              payload: { contains: `"appointmentId":"${current.id}"` },
            },
            data: { runAt: sendAt },
          });
        } else {
          await queueReminder(tx, current.id, input.start);
        }
      }
      return updated;
    });
    await audit({
      actorId: input.actorId,
      action: "appointment.reschedule",
      entity: "Appointment",
      entityId: appointment.id,
      meta: { start: appointment.start.toISOString() },
    });
    return appointment;
  } catch (error) {
    if (error instanceof SlotTakenError) {
      await audit({
        actorId: input.actorId,
        action: "appointment.overlap_rejected",
        entity: "Appointment",
        entityId: input.appointmentId,
        meta: { start: input.start.toISOString() },
      });
    }
    throw error;
  }
}

export async function setAppointmentStatus(input: {
  appointmentId: string;
  status: AppointmentStatus;
  actorId?: string | null;
}) {
  const appointment = await prisma.$transaction(async (tx) => {
    const current = await tx.appointment.findUnique({ where: { id: input.appointmentId } });
    if (!current) throw new Error("Visit not found.");
    if (current.status === "cancelled" && input.status !== "cancelled") {
      await lockProvider(tx, current.providerId);
      await assertFree(tx, {
        providerId: current.providerId,
        patientId: current.patientId,
        start: current.start,
        end: current.end,
        excludeId: current.id,
      });
    }
    const updated = await tx.appointment.update({
      where: { id: current.id },
      data: { status: input.status },
    });
    if (input.status === "cancelled") {
      await clearPendingReminder(tx, current.id, "Appointment cancelled.");
    }
    return updated;
  });
  await audit({
    actorId: input.actorId,
    action: "appointment.status",
    entity: "Appointment",
    entityId: appointment.id,
    meta: { status: appointment.status },
  });
  return appointment;
}

export function slotPlan(date: string, durationMin: number, timeZone: string) {
  const slots: { value: string; start: Date; end: Date }[] = [];
  for (let minutes = CLINIC_OPEN_MIN; minutes + durationMin <= CLINIC_CLOSE_MIN; minutes += SLOT_STEP_MIN) {
    const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
    const mm = String(minutes % 60).padStart(2, "0");
    const value = `${date}T${hh}:${mm}`;
    const start = zonedTimeToUtc(value, timeZone);
    if (!start) continue;
    slots.push({ value, start, end: new Date(start.getTime() + durationMin * 60_000) });
  }
  return slots;
}

export function slotBusy(
  slot: { start: Date; end: Date },
  visits: { start: Date; end: Date }[],
) {
  return visits.some((visit) => rangesOverlap(slot.start, slot.end, visit.start, visit.end));
}
