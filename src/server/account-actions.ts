"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith, requireUser, setSessionCookie } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { checked, field, firstIssue } from "@/lib/form";
import { hasPermission, PERMISSIONS, STAFF_DENIED, type PermissionKey } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { revalidateClinic } from "@/lib/revalidate";
import { isTimeZone } from "@/lib/time";
import { emailSchema, nameSchema, passwordSchema, roleNameSchema } from "@/lib/validators";

const permissionKeys = new Set<string>(PERMISSIONS.map(([key]) => key));

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const nameResult = nameSchema.safeParse(field(formData, "name"));
  if (!nameResult.success) return { error: firstIssue(nameResult.error) };
  const emailResult = emailSchema.safeParse(field(formData, "email"));
  if (!emailResult.success) return { error: firstIssue(emailResult.error) };
  const phone = field(formData, "phone").trim();
  if (phone.length > 30) return { error: "Phone number is too long." };
  const timezone = field(formData, "timezone").trim();
  if (!isTimeZone(timezone)) return { error: "Choose a valid timezone." };
  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: nameResult.data, email: emailResult.data, phone, timezone },
    });
    await setSessionCookie({
      sub: updated.id,
      role: user.role.name,
      email: updated.email,
      sv: updated.sessionVersion,
    });
  } catch (error) {
    return { error: dbError(error, "Could not save your profile.") };
  }
  await audit({ actorId: user.id, action: "profile.update", entity: "User", entityId: user.id });
  revalidateClinic();
  return { ok: "Profile saved." };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = field(formData, "current");
  const nextResult = passwordSchema.safeParse(field(formData, "password"));
  if (!nextResult.success) return { error: firstIssue(nextResult.error) };
  if (field(formData, "password") !== field(formData, "confirm")) return { error: "Passwords do not match." };
  const matches = await compare(current, user.passwordHash);
  if (!matches) return { error: "Current password is incorrect." };
  const passwordHash = await hash(nextResult.data, 10);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  await setSessionCookie({
    sub: updated.id,
    role: user.role.name,
    email: updated.email,
    sv: updated.sessionVersion,
  });
  await audit({ actorId: user.id, action: "profile.password", entity: "User", entityId: user.id });
  return { ok: "Password updated." };
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("users.write");
  if (!gate.user) return { error: gate.error };
  const nameResult = nameSchema.safeParse(field(formData, "name"));
  if (!nameResult.success) return { error: firstIssue(nameResult.error) };
  const emailResult = emailSchema.safeParse(field(formData, "email"));
  if (!emailResult.success) return { error: firstIssue(emailResult.error) };
  const passwordResult = passwordSchema.safeParse(field(formData, "password"));
  if (!passwordResult.success) return { error: firstIssue(passwordResult.error) };
  const role = await prisma.role.findUnique({ where: { id: field(formData, "roleId") } });
  if (!role) return { error: "Choose a role." };
  if (!hasPermission(gate.user, "roles.manage") && role.name !== "USER") {
    return { error: "Staff can create patient accounts. An administrator assigns other roles." };
  }
  try {
    const user = await prisma.user.create({
      data: {
        name: nameResult.data,
        email: emailResult.data,
        passwordHash: await hash(passwordResult.data, 10),
        roleId: role.id,
        phone: field(formData, "phone").trim().slice(0, 30),
        active: true,
      },
    });
    await audit({
      actorId: gate.user.id,
      action: "user.create",
      entity: "User",
      entityId: user.id,
      meta: { role: role.name },
    });
  } catch (error) {
    return { error: dbError(error, "Could not create that account.") };
  }
  revalidateClinic();
  return { ok: "Account created." };
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("users.write");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) return { error: "Account not found." };
  const nameResult = nameSchema.safeParse(field(formData, "name"));
  if (!nameResult.success) return { error: firstIssue(nameResult.error) };
  const emailResult = emailSchema.safeParse(field(formData, "email"));
  if (!emailResult.success) return { error: firstIssue(emailResult.error) };
  const phone = field(formData, "phone").trim();
  if (phone.length > 30) return { error: "Phone number is too long." };
  const timezone = field(formData, "timezone").trim() || existing.timezone;
  if (!isTimeZone(timezone)) return { error: "Choose a valid timezone." };
  const active = checked(formData, "active");
  let roleId = existing.roleId;
  const requestedRole = field(formData, "roleId");
  if (requestedRole && requestedRole !== existing.roleId) {
    if (!hasPermission(gate.user, "roles.manage")) {
      return { error: "Only an administrator can change roles." };
    }
    const role = await prisma.role.findUnique({ where: { id: requestedRole } });
    if (!role) return { error: "Choose a role." };
    roleId = role.id;
  }
  const password = field(formData, "password");
  let passwordHash: string | undefined;
  if (password) {
    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) return { error: firstIssue(passwordResult.error) };
    passwordHash = await hash(passwordResult.data, 10);
  }
  if (!active && existing.id === gate.user.id) return { error: "You cannot disable your own account." };
  try {
    await prisma.user.update({
      where: { id },
      data: {
        name: nameResult.data,
        email: emailResult.data,
        phone,
        timezone,
        active,
        roleId,
        ...(passwordHash ? { passwordHash, sessionVersion: { increment: 1 } } : {}),
        ...(!active || roleId !== existing.roleId ? { sessionVersion: { increment: 1 } } : {}),
      },
    });
  } catch (error) {
    return { error: dbError(error, "Could not update that account.") };
  }
  await audit({
    actorId: gate.user.id,
    action: "user.update",
    entity: "User",
    entityId: id,
    meta: { active, roleChanged: roleId !== existing.roleId },
  });
  revalidateClinic();
  return { ok: "Account updated." };
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("users.delete");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  if (id === gate.user.id) return { error: "You cannot delete your own account." };
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) return { error: "Account not found." };
  if (existing.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { active: true, role: { name: "ADMIN" } } });
    if (admins <= 1) return { error: "Keep at least one active administrator." };
  }
  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    return { error: dbError(error, "Could not delete that account. Disable it if visits are still attached.") };
  }
  await audit({ actorId: gate.user.id, action: "user.delete", entity: "User", entityId: id });
  revalidateClinic();
  redirect("/admin/users");
}

export async function createRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("roles.manage");
  if (!gate.user) return { error: gate.error };
  const nameResult = roleNameSchema.safeParse(field(formData, "name"));
  if (!nameResult.success) return { error: firstIssue(nameResult.error) };
  const description = field(formData, "description").trim();
  if (description.length < 4 || description.length > 200) return { error: "Describe the role in a short sentence." };
  try {
    const role = await prisma.role.create({
      data: { name: nameResult.data, description, system: false },
    });
    await audit({ actorId: gate.user.id, action: "role.create", entity: "Role", entityId: role.id });
  } catch (error) {
    return { error: dbError(error, "Could not create that role.") };
  }
  revalidateClinic();
  return { ok: "Role created. Assign permissions below." };
}

export async function updateRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("roles.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return { error: "Role not found." };
  const description = field(formData, "description").trim();
  if (description.length < 4 || description.length > 200) return { error: "Describe the role in a short sentence." };
  let keys = formData.getAll("perm").filter((value): value is string => typeof value === "string" && permissionKeys.has(value));
  if (role.name === "STAFF") keys = keys.filter((key) => !STAFF_DENIED.has(key as PermissionKey));
  if (role.name === "ADMIN") {
    if (!keys.includes("roles.manage")) keys.push("roles.manage");
    if (!keys.includes("users.delete")) keys.push("users.delete");
  }
  if (role.name === "USER") keys = [];
  const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
  await prisma.$transaction([
    prisma.role.update({ where: { id }, data: { description } }),
    prisma.rolePermission.deleteMany({ where: { roleId: id } }),
    prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
    }),
  ]);
  await audit({
    actorId: gate.user.id,
    action: "role.update",
    entity: "Role",
    entityId: id,
    meta: { permissions: permissions.map((permission) => permission.key) },
  });
  revalidateClinic();
  if (role.name === "STAFF") return { ok: "STAFF saved. That role still cannot delete users or edit roles." };
  if (role.name === "USER") return { ok: "Patient accounts stay on the patient desk. Desk permissions were not added." };
  return { ok: "Role saved." };
}

export async function deleteRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("roles.manage");
  if (!gate.user) return { error: gate.error };
  const role = await prisma.role.findUnique({ where: { id: field(formData, "id") }, include: { _count: { select: { users: true } } } });
  if (!role) return { error: "Role not found." };
  if (role.system) return { error: "System roles stay in place. Edit their permissions instead." };
  if (role._count.users > 0) return { error: "Move accounts off this role before deleting it." };
  await prisma.role.delete({ where: { id: role.id } });
  await audit({ actorId: gate.user.id, action: "role.delete", entity: "Role", entityId: role.id });
  revalidateClinic();
  return { ok: "Role deleted." };
}
