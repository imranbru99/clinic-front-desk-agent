"use server";

import { unlink } from "node:fs/promises";
import path from "node:path";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith } from "@/lib/auth";
import { field } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { revalidateClinic } from "@/lib/revalidate";

export async function deleteMediaAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("media.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) return { error: "File not found." };
  await prisma.mediaAsset.delete({ where: { id } });
  if (asset.url.startsWith("/uploads/")) {
    const filename = path.basename(asset.url);
    await unlink(path.join(process.cwd(), "public", "uploads", filename)).catch(() => undefined);
  }
  await audit({ actorId: gate.user.id, action: "media.delete", entity: "MediaAsset", entityId: id });
  revalidateClinic();
  return { ok: "File removed." };
}
