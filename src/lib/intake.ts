import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { noteSchema } from "@/lib/validators";
import { firstIssue } from "@/lib/form";

export function validateIntake(input: {
  memberIdLast4: string;
  reasonNote: string;
  allergyNote: string;
  medicationNote: string;
  completed: boolean;
}) {
  const memberIdLast4 = input.memberIdLast4.trim();
  const reason = noteSchema.safeParse(input.reasonNote);
  if (!reason.success) return { error: firstIssue(reason.error) };
  const allergy = noteSchema.safeParse(input.allergyNote);
  if (!allergy.success) return { error: firstIssue(allergy.error) };
  const medication = noteSchema.safeParse(input.medicationNote);
  if (!medication.success) return { error: firstIssue(medication.error) };
  if (memberIdLast4 && !/^\d{4}$/.test(memberIdLast4)) {
    return { error: "Enter exactly 4 digits. Do not submit the full member ID." };
  }
  if (input.completed) {
    if (!/^\d{4}$/.test(memberIdLast4)) {
      return { error: "Add the last 4 digits of the member ID before marking intake complete." };
    }
    if (reason.data.length < 3) {
      return { error: "Add a short reason for the visit before marking intake complete." };
    }
  }
  return {
    error: null,
    data: {
      memberIdLast4,
      reasonNote: reason.data,
      allergyNote: allergy.data,
      medicationNote: medication.data,
      completed: input.completed,
    },
  };
}

export async function writeIntake(input: {
  appointmentId: string;
  memberIdLast4: string;
  reasonNote: string;
  allergyNote: string;
  medicationNote: string;
  completed: boolean;
  actorId?: string | null;
}) {
  const parsed = validateIntake(input);
  if (!parsed.data) return { error: parsed.error ?? "Check the intake form." };
  const appointment = await prisma.appointment.findUnique({ where: { id: input.appointmentId } });
  if (!appointment) return { error: "Visit not found." };
  if (appointment.status === "cancelled") return { error: "Cancelled visits do not take intake updates." };
  const intake = await prisma.intake.upsert({
    where: { appointmentId: appointment.id },
    update: parsed.data,
    create: { appointmentId: appointment.id, ...parsed.data },
  });
  await audit({
    actorId: input.actorId,
    action: "intake.save",
    entity: "Intake",
    entityId: intake.id,
    meta: { appointmentId: appointment.id, completed: intake.completed },
  });
  return { error: null, intake };
}
