import { ActionForm } from "@/components/action-form";
import { StatusBadge } from "@/components/badges";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { clinicZone, getFlag } from "@/lib/settings";
import { formatWhen } from "@/lib/time";
import { enqueueReminderJobAction, runJobsAction, sendRemindersAction } from "@/server/desk-actions";

export default async function JobsPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "jobs.manage")) return <Forbidden action="running jobs" />;
  const [jobs, due, pendingReminders, enabled, zone] = await Promise.all([
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.reminder.count({ where: { status: "pending", sendAt: { lte: new Date() } } }),
    prisma.reminder.count({ where: { status: "pending" } }),
    getFlag("remindersEnabled", true),
    clinicZone(),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Jobs</h1>
        <p>
          VISIT_REMINDER marks due in-app reminders sent and writes a notification. npm run jobs does the same work from the command line. Reminders are {enabled ? "enabled" : "off"}. {due} due, {pendingReminders} pending.
        </p>
      </header>
      <div className="row-actions">
        <ActionForm action={runJobsAction} submitLabel="Run due jobs" pendingLabel="Running…" />
        <ActionForm action={enqueueReminderJobAction} submitLabel="Enqueue VISIT_REMINDER" submitClassName="btn" />
        <ActionForm action={sendRemindersAction} submitLabel="Mark due reminders sent" submitClassName="btn" pendingLabel="Sending…" />
      </div>
      <section className="card" style={{ marginTop: "1rem" }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Status</th>
                <th>Run at</th>
                <th>Attempts</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td>{job.type}</td>
                  <td>
                    <StatusBadge status={job.status} />
                  </td>
                  <td>{formatWhen(job.runAt, zone)}</td>
                  <td>{job.attempts}</td>
                  <td className="fine">{job.lastError}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
