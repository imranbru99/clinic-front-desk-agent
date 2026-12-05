import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { clinicZone } from "@/lib/settings";
import { formatWhen } from "@/lib/time";
import { deleteMessageAction } from "@/server/content-actions";

export default async function MessagesPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "messages.read")) return <Forbidden action="reading contact messages" />;
  const zone = await clinicZone();
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <>
      <header className="page-intro">
        <h1>Messages</h1>
        <p>Saved from the public contact form. This inbox is not a clinical triage queue.</p>
      </header>
      <div className="stack">
        {messages.map((message) => (
          <article key={message.id} className="card card-pad stack">
            <header className="visit-line">
              <strong>{message.subject}</strong>
              <span className="fine">{formatWhen(message.createdAt, zone)}</span>
            </header>
            <p>
              {message.name} · {message.email}
              {message.company ? ` · ${message.company}` : ""}
            </p>
            <p>{message.body}</p>
            <ActionForm action={deleteMessageAction} submitLabel="Delete" submitClassName="btn btn-small btn-danger">
              <input type="hidden" name="id" value={message.id} />
            </ActionForm>
          </article>
        ))}
        {messages.length === 0 ? <p>No messages yet.</p> : null}
      </div>
    </>
  );
}
