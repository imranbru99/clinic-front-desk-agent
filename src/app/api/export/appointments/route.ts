import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isAppointmentStatus } from "@/lib/constants";
import { csvRow } from "@/lib/csv";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "export.csv")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "";
  const visits = await prisma.appointment.findMany({
    where: status && isAppointmentStatus(status) ? { status } : {},
    orderBy: { start: "asc" },
    include: {
      patient: { select: { name: true, email: true } },
      provider: { select: { name: true, specialty: true } },
      reason: { select: { name: true, durationMin: true } },
      intake: true,
    },
  });
  const lines = [
    csvRow([
      "appointment_id",
      "status",
      "start",
      "end",
      "patient_name",
      "patient_email",
      "provider",
      "specialty",
      "reason",
      "duration_min",
      "intake_completed",
      "member_id_last4",
      "reason_note",
      "allergy_note",
      "medication_note",
    ]),
    ...visits.map((visit) =>
      csvRow([
        visit.id,
        visit.status,
        visit.start.toISOString(),
        visit.end.toISOString(),
        visit.patient.name,
        visit.patient.email,
        visit.provider.name,
        visit.provider.specialty,
        visit.reason.name,
        visit.reason.durationMin,
        visit.intake?.completed ? "true" : "false",
        visit.intake?.memberIdLast4 ?? "",
        visit.intake?.reasonNote ?? "",
        visit.intake?.allergyNote ?? "",
        visit.intake?.medicationNote ?? "",
      ]),
    ),
  ];
  return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"appointments.csv\"",
      "Cache-Control": "no-store",
    },
  });
}
