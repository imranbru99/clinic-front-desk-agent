"use server";

import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith } from "@/lib/auth";
import { bookAppointment, rescheduleAppointment, setAppointmentStatus, SlotTakenError } from "@/lib/booking";
import { isAppointmentStatus, JOB_VISIT_REMINDER } from "@/lib/constants";
import { checked, field, firstIssue } from "@/lib/form";
import { writeIntake } from "@/lib/intake";
import { enqueueJob, processPendingJobs } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { sendDueReminders } from "@/lib/reminders";
import { revalidateClinic } from "@/lib/revalidate";
import { clinicZone } from "@/lib/settings";
import { zonedTimeToUtc } from "@/lib/time";
import { providerSchema, reasonSchema } from "@/lib/validators";

function actionError(error: unknown, fallback: string) {
  if (error instanceof SlotTakenError) return error.message;
  if (error instanceof Error && error.message && !(error.message.startsWith("Invalid"))) return error.message;
  return fallback;
}

export async function saveProviderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("providers.manage");
  if (!gate.user) return { error: gate.error };
  const parsed = providerSchema.safeParse({
    name: field(formData, "name"),
    specialty: field(formData, "specialty"),
    active: checked(formData, "active"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const id = field(formData, "id");
  try {
    if (id) {
      await prisma.provider.update({ where: { id }, data: parsed.data });
      await audit({ actorId: gate.user.id, action: "provider.update", entity: "Provider", entityId: id });
    } else {
      const created = await prisma.provider.create({ data: parsed.data });
      await audit({ actorId: gate.user.id, action: "provider.create", entity: "Provider", entityId: created.id });
    }
  } catch (error) {
    return { error: actionError(error, "Could not save that provider.") };
  }
  revalidateClinic();
  return { ok: "Provider saved." };
}

export async function deleteProviderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("providers.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const count = await prisma.appointment.count({ where: { providerId: id } });
  if (count > 0) return { error: "This provider still has visits. Deactivate them instead of deleting." };
  try {
    await prisma.provider.delete({ where: { id } });
  } catch (error) {
    return { error: actionError(error, "Could not delete that provider.") };
  }
  await audit({ actorId: gate.user.id, action: "provider.delete", entity: "Provider", entityId: id });
  revalidateClinic();
  return { ok: "Provider removed." };
}

export async function saveReasonAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("reasons.manage");
  if (!gate.user) return { error: gate.error };
  const durationMin = Number(field(formData, "durationMin"));
  const parsed = reasonSchema.safeParse({
    name: field(formData, "name"),
    durationMin,
    active: checked(formData, "active"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const id = field(formData, "id");
  try {
    if (id) {
      await prisma.visitReason.update({ where: { id }, data: parsed.data });
      await audit({ actorId: gate.user.id, action: "reason.update", entity: "VisitReason", entityId: id });
    } else {
      const created = await prisma.visitReason.create({ data: parsed.data });
      await audit({ actorId: gate.user.id, action: "reason.create", entity: "VisitReason", entityId: created.id });
    }
  } catch (error) {
    const { dbError } = await import("@/lib/db-error");
    return { error: dbError(error, "Could not save that visit reason.") };
  }
  revalidateClinic();
  return { ok: "Visit reason saved." };
}

export async function deleteReasonAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("reasons.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const count = await prisma.appointment.count({ where: { reasonId: id } });
  if (count > 0) return { error: "Visits still use this reason. Mark it inactive instead." };
  try {
    await prisma.visitReason.delete({ where: { id } });
  } catch (error) {
    return { error: actionError(error, "Could not delete that reason.") };
  }
  await audit({ actorId: gate.user.id, action: "reason.delete", entity: "VisitReason", entityId: id });
  revalidateClinic();
  return { ok: "Visit reason removed." };
}

export async function createAppointmentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("appointments.manage");
  if (!gate.user) return { error: gate.error };
  const zone = await clinicZone();
  const start = zonedTimeToUtc(field(formData, "start"), zone);
  if (!start) return { error: "Enter a valid date and time in clinic time." };
  const statusRaw = field(formData, "status") || "requested";
  if (!isAppointmentStatus(statusRaw)) return { error: "Choose a visit status." };
  try {
    const appointment = await bookAppointment({
      patientId: field(formData, "patientId"),
      providerId: field(formData, "providerId"),
      reasonId: field(formData, "reasonId"),
      start,
      status: statusRaw,
      actorId: gate.user.id,
      allowPast: true,
    });
    revalidateClinic();
    redirect(`/admin/appointments/${appointment.id}`);
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error && String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    return { error: actionError(error, "Could not book that visit.") };
  }
}

export async function rescheduleDeskAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("appointments.manage");
  if (!gate.user) return { error: gate.error };
  const zone = await clinicZone();
  const start = zonedTimeToUtc(field(formData, "start"), zone);
  if (!start) return { error: "Enter a valid date and time in clinic time." };
  try {
    await rescheduleAppointment({
      appointmentId: field(formData, "appointmentId"),
      start,
      actorId: gate.user.id,
      allowPast: true,
    });
  } catch (error) {
    return { error: actionError(error, "Could not move that visit.") };
  }
  revalidateClinic();
  return { ok: "Visit moved. Overlap was checked against this provider's other visits." };
}

export async function setStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("appointments.manage");
  if (!gate.user) return { error: gate.error };
  const status = field(formData, "status");
  if (!isAppointmentStatus(status)) return { error: "Choose a visit status." };
  try {
    await setAppointmentStatus({
      appointmentId: field(formData, "appointmentId"),
      status,
      actorId: gate.user.id,
    });
  } catch (error) {
    return { error: actionError(error, "Could not update that visit.") };
  }
  revalidateClinic();
  return { ok: `Status set to ${status}.` };
}

export async function deleteAppointmentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("appointments.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "appointmentId");
  const existing = await prisma.appointment.findUnique({ where: { id } });
  if (!existing) return { error: "Visit not found." };
  await prisma.$transaction(async (tx) => {
    await tx.job.updateMany({
      where: {
        type: JOB_VISIT_REMINDER,
        status: "pending",
        payload: { contains: `"appointmentId":"${id}"` },
      },
      data: { status: "cancelled", finishedAt: new Date(), lastError: "Appointment deleted." },
    });
    await tx.appointment.delete({ where: { id } });
  });
  await audit({ actorId: gate.user.id, action: "appointment.delete", entity: "Appointment", entityId: id });
  revalidateClinic();
  redirect("/admin/appointments");
}

export async function saveDeskIntakeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("intakes.manage");
  if (!gate.user) return { error: gate.error };
  const result = await writeIntake({
    appointmentId: field(formData, "appointmentId"),
    memberIdLast4: field(formData, "memberIdLast4"),
    reasonNote: field(formData, "reasonNote"),
    allergyNote: field(formData, "allergyNote"),
    medicationNote: field(formData, "medicationNote"),
    completed: checked(formData, "completed"),
    actorId: gate.user.id,
  });
  if (result.error) return { error: result.error };
  revalidateClinic();
  return { ok: "Intake saved. Notes are stored as written, without clinical review." };
}

export async function resetIntakeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("intakes.manage");
  if (!gate.user) return { error: gate.error };
  const appointmentId = field(formData, "appointmentId");
  const intake = await prisma.intake.findUnique({ where: { appointmentId } });
  if (!intake) return { error: "No intake checklist is attached." };
  await prisma.intake.update({
    where: { id: intake.id },
    data: { memberIdLast4: "", reasonNote: "", allergyNote: "", medicationNote: "", completed: false },
  });
  await audit({ actorId: gate.user.id, action: "intake.reset", entity: "Intake", entityId: intake.id });
  revalidateClinic();
  return { ok: "Intake cleared." };
}

export async function deleteIntakeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("intakes.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  try {
    await prisma.intake.delete({ where: { id } });
  } catch (error) {
    return { error: actionError(error, "Could not delete that intake.") };
  }
  await audit({ actorId: gate.user.id, action: "intake.delete", entity: "Intake", entityId: id });
  revalidateClinic();
  return { ok: "Intake row removed. Saving the form again creates a new checklist." };
}

export async function runJobsAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const gate = await actorWith("jobs.manage");
  if (!gate.user) return { error: gate.error };
  const result = await processPendingJobs();
  await audit({
    actorId: gate.user.id,
    action: "jobs.run",
    entity: "Job",
    meta: result,
  });
  revalidateClinic();
  return {
    ok: `Processed ${result.processed}, failed ${result.failed}, deferred ${result.deferred}, reminders sent ${result.remindersSent}.`,
  };
}

export async function enqueueReminderJobAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const gate = await actorWith("jobs.manage");
  if (!gate.user) return { error: gate.error };
  const job = await enqueueJob(JOB_VISIT_REMINDER, { source: "admin" }, new Date());
  await audit({ actorId: gate.user.id, action: "jobs.enqueue", entity: "Job", entityId: job.id, meta: { type: JOB_VISIT_REMINDER } });
  revalidateClinic();
  return { ok: "VISIT_REMINDER queued. Run jobs, or use the button that marks due reminders sent." };
}

export async function sendRemindersAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const gate = await actorWith("jobs.manage");
  if (!gate.user) return { error: gate.error };
  const result = await sendDueReminders(gate.user.id);
  revalidateClinic();
  if (result.disabled) {
    return { error: "Reminders are turned off in settings. Nothing was sent." };
  }
  return { ok: result.sent === 0 ? "No in-app reminders were due." : `Marked ${result.sent} reminder(s) sent.` };
}
