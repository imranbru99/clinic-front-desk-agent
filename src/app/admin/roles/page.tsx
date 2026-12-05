import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { PERMISSIONS, STAFF_DENIED, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createRoleAction, deleteRoleAction, updateRoleAction } from "@/server/account-actions";

export default async function RolesPage() {
  const actor = await requireDesk();
  if (!hasPermission(actor, "roles.manage")) return <Forbidden action="editing roles" />;
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
  });
  return (
    <>
      <header className="page-intro">
        <h1>Roles</h1>
        <p>Permissions are stored on RolePermission rows. The STAFF role cannot be given user deletion or role editing. Patient accounts cannot be given desk permissions.</p>
      </header>
      <ActionForm action={createRoleAction} className="card card-pad form-grid" submitLabel="Create role">
        <label className="field">
          Name
          <input className="input" name="name" placeholder="BILLING" required />
        </label>
        <label className="field">
          Description
          <input className="input" name="description" required />
        </label>
      </ActionForm>
      <div className="stack" style={{ marginTop: "1rem" }}>
        {roles.map((role) => {
          return (
            <section key={role.id} className="card card-pad stack">
              <h2 style={{ margin: 0 }}>
                {role.name} {role.system ? <span className="badge badge-neutral">system</span> : null}
              </h2>
              <p className="fine">{role._count.users} accounts</p>
              <ActionForm action={updateRoleAction} className="form-grid" submitLabel="Save role">
                <input type="hidden" name="id" value={role.id} />
                <label className="field">
                  Description
                  <input className="input" name="description" defaultValue={role.description} required />
                </label>
                <div className="split">
                  {PERMISSIONS.map(([key, description]) => {
                    const lockedStaff = role.name === "STAFF" && STAFF_DENIED.has(key);
                    const lockedUser = role.name === "USER";
                    const checked = role.permissions.some((row) => row.permission.key === key);
                    return (
                      <label key={key} className="check">
                        <input type="checkbox" name="perm" value={key} defaultChecked={checked && !lockedStaff && !lockedUser} disabled={lockedStaff || lockedUser} />
                        <span>
                          {key}
                          <span className="hint" style={{ display: "block" }}>
                            {description}
                            {lockedStaff ? " Locked off for STAFF." : ""}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </ActionForm>
              {!role.system ? (
                <ActionForm action={deleteRoleAction} submitLabel="Delete role" submitClassName="btn btn-danger btn-small" confirmMessage="Delete this role?">
                  <input type="hidden" name="id" value={role.id} />
                </ActionForm>
              ) : null}
            </section>
          );
        })}
      </div>
    </>
  );
}
