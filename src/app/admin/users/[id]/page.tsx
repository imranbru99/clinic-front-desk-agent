import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteUserAction, updateUserAction } from "@/server/account-actions";

const zones = ["America/Chicago", "America/New_York", "America/Denver", "America/Los_Angeles", "America/Phoenix", "UTC"];

export default async function UserEditPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireDesk();
  if (!hasPermission(actor, "users.write")) return <Forbidden action="editing accounts" />;
  const { id } = await params;
  const [person, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!person) notFound();
  const canRoles = hasPermission(actor, "roles.manage");
  const canDelete = hasPermission(actor, "users.delete");
  const options = zones.includes(person.timezone) ? zones : [person.timezone, ...zones];
  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <Link href="/admin/users">Accounts</Link>
        </p>
        <h1>{person.name}</h1>
        <p>
          {person.role.name}
          {person.role.name === "USER" ? " · patient" : ""}
        </p>
      </header>
      <ActionForm action={updateUserAction} className="card card-pad form-grid" submitLabel="Save account">
        <input type="hidden" name="id" value={person.id} />
        <label className="field">
          Name
          <input className="input" name="name" defaultValue={person.name} required />
        </label>
        <label className="field">
          Email
          <input className="input" name="email" type="email" defaultValue={person.email} required />
        </label>
        <label className="field">
          Phone
          <input className="input" name="phone" defaultValue={person.phone} />
        </label>
        <label className="field">
          Timezone
          <select className="select" name="timezone" defaultValue={person.timezone}>
            {options.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>
        {canRoles ? (
          <label className="field">
            Role
            <select className="select" name="roleId" defaultValue={person.roleId}>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="fine">Role: {person.role.name}. Staff cannot change roles.</p>
        )}
        <label className="check">
          <input type="checkbox" name="active" defaultChecked={person.active} /> Active
        </label>
        <label className="field">
          Set a new password
          <input className="input" name="password" type="text" placeholder="Leave blank to keep the current password" />
        </label>
      </ActionForm>
      {canDelete ? (
        <div style={{ marginTop: "1rem" }}>
          <ActionForm action={deleteUserAction} submitLabel="Delete account" submitClassName="btn btn-danger" confirmMessage="Delete this account? Visits still attached will block the delete.">
            <input type="hidden" name="id" value={person.id} />
          </ActionForm>
        </div>
      ) : (
        <p className="fine" style={{ marginTop: "0.8rem" }}>
          Staff cannot delete accounts. Disable the account instead.
        </p>
      )}
    </>
  );
}
