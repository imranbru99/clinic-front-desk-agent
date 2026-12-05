import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const COOKIE_NAME = "cfd_session";

export type SessionClaims = {
  sub: string;
  role: string;
  email: string;
  sv: number;
};

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

export function sessionCookieOptions(maxAge: number) {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: url.startsWith("https://"),
    path: "/",
    maxAge,
  };
}

export async function signSession(claims: SessionClaims) {
  const key = secretKey();
  if (!key) throw new Error("JWT_SECRET is missing or shorter than 32 characters.");
  return new SignJWT({
    role: claims.role,
    email: claims.email,
    sv: claims.sv,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function verifySession(token: string): Promise<SessionClaims | null> {
  const key = secretKey();
  if (!key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    if (!payload.sub || typeof payload.role !== "string" || typeof payload.email !== "string") {
      return null;
    }
    const sv = typeof payload.sv === "number" ? payload.sv : Number(payload.sv);
    if (!Number.isFinite(sv)) return null;
    return { sub: payload.sub, role: payload.role, email: payload.email, sv };
  } catch {
    return null;
  }
}
