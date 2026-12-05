import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { COOKIE_NAME, sessionCookieOptions, signSession, verifySession, type SessionClaims } from "@/lib/session";

export type AuthUser = Prisma.UserGetPayload<{
  include: { role: { include: { permissions: { include: { permission: true } } } } };
}>;

const userInclude = {
  role: { include: { permissions: { include: { permission: true } } } },
} as const;

export async function readRequestSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function setSessionCookie(claims: SessionClaims) {
  const token = await signSession(claims);
  (await cookies()).set(COOKIE_NAME, token, sessionCookieOptions(60 * 60 * 24 * 7));
}

export async function clearSessionCookie() {
  (await cookies()).set(COOKIE_NAME, "", sessionCookieOptions(0));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await readRequestSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: userInclude,
  });
  if (!user || !user.active) return null;
  if (user.sessionVersion !== session.sv) return null;
  if (user.role.name !== session.role) return null;
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout");
  return user;
}

export async function requirePatient() {
  const user = await requireUser();
  if (user.role.name !== "USER") redirect("/admin");
  return user;
}

export async function requireDesk() {
  const user = await requireUser();
  if (user.role.name === "USER") redirect("/app");
  return user;
}

export function homeFor(role: string) {
  return role === "USER" ? "/app" : "/admin";
}

export async function actorWith(permission: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout");
  if (user.role.name === "USER" || !hasPermission(user, permission)) {
    return { user: null, error: "You do not have permission to do that." as const };
  }
  return { user, error: null };
}
