export const site = {
  name: "Medical Clinic Front-Desk Agent",
  shortName: "Clinic Desk",
  description:
    "A clinic front desk for appointments, providers, visit reasons, and intake checklists. Patients book a slot and record insurance last-4, a reason note, allergies, and medications. Staff confirm, reschedule, or mark arrived and no-show. This is scheduling and intake, not diagnosis or treatment advice.",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
};

export const DISCLAIMER =
  "Clinic Desk schedules visits and stores the intake notes a patient typed. It does not diagnose, prescribe, interpret symptoms, or recommend treatment. Allergy and medication notes are kept as written for the front desk. They are not clinical advice.";

export const DISCLAIMER_SHORT =
  "Scheduling and intake only. This app does not diagnose, prescribe, or give treatment advice.";
