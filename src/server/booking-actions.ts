"use server";

import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { requirePatient } from "@/lib/auth";
import { bookAppointment, rescheduleAppointment, setAppointmentStatus, SlotTakenError } from "@/lib/booking";
import { checked, field } from "@/lib/form";
import { writeIntake } from "@/lib/intake";
import { notifyStaff } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { revalidateClinic } from "@/lib/revalidate";
import { clinicZone } from "@/lib/settings";
import { formatWhen, zonedTimeToUtc } from "@/lib/time";

function bookingError(error: unknown) {
  if (error instanceof SlotTakenError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Could not save that visit.";
}

export async function bookVisitAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePatient();
  const zone = await clinicZone();
  const start = zonedTimeToUtc(field(formData, "start"), zone);
  if (!start) return { error: "Choose one of the open slots." };
  try {
    const appointment = await bookAppointment({
      patientId: user.id,
      providerId: field(formData, "providerId"),
      reasonId: field(formData, "reasonId"),
      start,
      actorId: user.id,
      enforceGrid: true,
    });
    const [provider, reason] = await Promise.all([
      prisma.provider.findUnique({ where: { id: appointment.providerId } }),
      prisma.visitReason.findUnique({ where: { id: appointment.reasonId } }),
    ]);
    await notifyStaff({
      title: "New visit request",
      body: `${user.name} requested ${reason?.name ?? "a visit"} with ${provider?.name ?? "a provider"} on ${formatWhen(appointment.start, zone)}.`,
      href: `/admin/appointments/${appointment.id}`,
    });
    revalidateClinic();
    redirect(`/app/visits/${appointment.id}`);
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error && String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    return { error: bookingError(error) };
  }
}

export async function saveOwnIntakeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePatient();
  const appointmentId = field(formData, "appointmentId");
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment || appointment.patientId !== user.id) return { error: "That visit is not on your schedule." };
  const result = await writeIntake({
    appointmentId,
    memberIdLast4: field(formData, "memberIdLast4"),
    reasonNote: field(formData, "reasonNote"),
    allergyNote: field(formData, "allergyNote"),
    medicationNote: field(formData, "medicationNote"),
    completed: checked(formData, "completed"),
    actorId: user.id,
  });
  if (result.error) return { error: result.error };
  revalidateClinic();
  return { ok: result.intake?.completed ? "Intake marked complete." : "Intake saved." };
}

export async function cancelOwnVisitAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePatient();
  const appointment = await prisma.appointment.findUnique({ where: { id: field(formData, "appointmentId") } });
  if (!appointment || appointment.patientId !== user.id) return { error: "That visit is not on your schedule." };
  if (appointment.status !== "requested" && appointment.status !== "confirmed") {
    return { error: "The front desk has already closed this visit. Call the clinic to change it." };
  }
  if (appointment.start.getTime() < Date.now()) {
    return { error: "This visit has already started. Ask the front desk to update it." };
  }
  try {
    await setAppointmentStatus({ appointmentId: appointment.id, status: "cancelled", actorId: user.id });
  } catch (error) {
    return { error: bookingError(error) };
  }
  await notifyStaff({
    title: "Visit cancelled by patient",
    body: `${user.name} cancelled a visit that was ${appointment.status}.`,
    href: `/admin/appointments/${appointment.id}`,
  });
  revalidateClinic();
  return { ok: "Visit cancelled. The slot is open for someone else." };
}

export async function rescheduleOwnVisitAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePatient();
  const zone = await clinicZone();
  const appointment = await prisma.appointment.findUnique({ where: { id: field(formData, "appointmentId") } });
  if (!appointment || appointment.patientId !== user.id) return { error: "That visit is not on your schedule." };
  if (appointment.status !== "requested" && appointment.status !== "confirmed") {
    return { error: "Ask the front desk to move a visit that is already marked arrived, no-show, or cancelled." };
  }
  const start = zonedTimeToUtc(field(formData, "start"), zone);
  if (!start) return { error: "Choose one of the open slots." };
  try {
    await rescheduleAppointment({
      appointmentId: appointment.id,
      start,
      actorId: user.id,
      enforceGrid: true,
    });
  } catch (error) {
    return { error: bookingError(error) };
  }
  await notifyStaff({
    title: "Patient moved a visit",
    body: `${user.name} moved a visit to ${formatWhen(start, zone)}.`,
    href: `/admin/appointments/${appointment.id}`,
  });
  revalidateClinic();
  return { ok: "Visit moved. A new in-app reminder is set for 24 hours before, when reminders are on." };
}
