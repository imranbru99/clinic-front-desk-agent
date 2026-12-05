import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createUserAction } from "@/server/account-actions";

export default async function UsersPage() {
  const actor = await requireDesk();
  if (!hasPermission(actor, "users.read")) return <Forbidden action="viewing accounts" />;
  const canWrite = hasPermission(actor, "users.write");
  const canRoles = hasPermission(actor, "roles.manage");
  const [users, roles] = await Promise.all([
    prisma.user.findMany({ orderBy: { name: "asc" }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  const creatable = canRoles ? roles : roles.filter((role) => role.name === "USER");
  return (
    <>
      <header className="page-intro">
        <h1>Accounts</h1>
        <p>Staff can add patient accounts and edit profiles. Only an administrator can change roles or delete an account.</p>
      </header>
      {canWrite ? (
        <ActionForm action={createUserAction} className="card card-pad form-grid" submitLabel="Create account">
          <div className="split">
            <label className="field">
              Name
              <input className="input" name="name" required />
            </label>
            <label className="field">
              Email
              <input className="input" name="email" type="email" required />
            </label>
            <label className="field">
              Temporary password
              <input className="input" name="password" type="text" required />
            </label>
            <label className="field">
              Phone
              <input className="input" name="phone" />
            </label>
            <label className="field">
              Role
              <select className="select" name="roleId" required>
                {creatable.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </ActionForm>
      ) : null}
      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {users.map((person) => (
                <tr key={person.id}>
                  <td>
                    {canWrite ? <Link href={`/admin/users/${person.id}`}>{person.name}</Link> : person.name}
                  </td>
                  <td>{person.email}</td>
                  <td>{person.role.name}</td>
                  <td>{person.active ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
