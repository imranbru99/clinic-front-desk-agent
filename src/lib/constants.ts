export const APPOINTMENT_STATUSES = ["requested", "confirmed", "arrived", "no-show", "cancelled"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const REMINDER_CHANNEL = "in-app";
export const JOB_VISIT_REMINDER = "VISIT_REMINDER";

export const CLINIC_OPEN_MIN = 8 * 60;
export const CLINIC_CLOSE_MIN = 17 * 60;
export const SLOT_STEP_MIN = 15;
export const BOOK_LEAD_MS = 5 * 60 * 1000;
export const BOOK_HORIZON_MS = 180 * 24 * 60 * 60 * 1000;
export const REMINDER_LEAD_MS = 24 * 60 * 60 * 1000;

export function isAppointmentStatus(value: string): value is AppointmentStatus {
  return (APPOINTMENT_STATUSES as readonly string[]).includes(value);
}
