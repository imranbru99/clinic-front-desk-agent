export const PERMISSIONS = [
  ["appointments.read", "View the day schedule and visit list"],
  ["appointments.manage", "Create, reschedule, confirm, and update visits"],
  ["providers.manage", "Create, edit, and retire providers"],
  ["reasons.manage", "Create, edit, and retire visit reasons"],
  ["intakes.read", "Read intake checklists"],
  ["intakes.manage", "Update or reset intake checklists"],
  ["users.read", "View accounts"],
  ["users.write", "Create and update accounts"],
  ["users.delete", "Delete accounts"],
  ["roles.manage", "Create and edit roles and their permissions"],
  ["audit.read", "Read the audit log"],
  ["jobs.manage", "View the job queue, enqueue reminders, and mark them sent"],
  ["settings.manage", "Edit settings, plans, testimonials, and feature flags"],
  ["blog.manage", "Write and publish blog posts"],
  ["notifications.read", "Read desk notifications"],
  ["export.csv", "Download the appointment CSV"],
  ["media.manage", "Upload and remove site files"],
  ["messages.read", "Read contact form messages"],
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number][0];

export const STAFF_DENIED = new Set<PermissionKey>(["users.delete", "roles.manage"]);

export function hasPermission(
  user: { role: { permissions: { permission: { key: string } }[] } },
  key: string,
) {
  return user.role.permissions.some((row) => row.permission.key === key);
}
