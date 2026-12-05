import { Prisma } from "@prisma/client";

export function dbError(error: unknown, fallback: string) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return "That value is already in use.";
    if (error.code === "P2003") return "This record is still linked to other data.";
    if (error.code === "P2025") return "That record is no longer there.";
  }
  return fallback;
}
