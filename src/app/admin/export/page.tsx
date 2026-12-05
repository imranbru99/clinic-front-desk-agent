import { Forbidden } from "@/components/forbidden";
import { APPOINTMENT_STATUSES } from "@/lib/constants";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export default async function ExportPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "export.csv")) return <Forbidden action="exporting CSV" />;
  return (
    <>
      <header className="page-intro">
        <h1>Export</h1>
        <p>The CSV includes visit times, status, and intake text. The member ID column is the stored last four digits only.</p>
      </header>
      <div className="stack">
        <p>
          <a className="btn btn-primary" href="/api/export/appointments">
            Download all visits
          </a>
        </p>
        <div className="row-actions">
          {APPOINTMENT_STATUSES.map((status) => (
            <a key={status} className="btn btn-small" href={`/api/export/appointments?status=${encodeURIComponent(status)}`}>
              {status}
            </a>
          ))}
        </div>
      </div>
    </>
  );
}
