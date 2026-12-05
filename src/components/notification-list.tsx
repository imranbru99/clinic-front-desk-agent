import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { markAllReadAction, markReadAction } from "@/server/content-actions";

export function NotificationList({
  items,
}: {
  items: { id: string; title: string; body: string; href: string | null; read: boolean; when: string }[];
}) {
  if (items.length === 0) {
    return (
      <p className="card card-pad fine">No notifications yet. Visit reminders appear here after they are marked sent.</p>
    );
  }
  return (
    <div className="stack">
      <ActionForm action={markAllReadAction} submitLabel="Mark all read" submitClassName="btn btn-small" />
      {items.map((item) => (
        <article key={item.id} className="card card-pad stack">
          <header className="visit-line">
            <strong>{item.title}</strong>
            <span className="fine">{item.when}</span>
          </header>
          <p>{item.body}</p>
          <div className="row-actions">
            {item.href ? (
              <Link className="btn btn-small" href={item.href}>
                Open
              </Link>
            ) : null}
            {item.read ? (
              <span className="badge badge-ok">Read</span>
            ) : (
              <ActionForm action={markReadAction} submitLabel="Mark read" submitClassName="btn btn-small">
                <input type="hidden" name="id" value={item.id} />
              </ActionForm>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
