import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { audit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const TYPES: Record<string, { ext: string; check: (bytes: Buffer) => boolean }> = {
  "image/png": { ext: "png", check: (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 },
  "image/jpeg": { ext: "jpg", check: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 },
  "image/webp": {
    ext: "webp",
    check: (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP",
  },
  "image/gif": {
    ext: "gif",
    check: (b) => b.length > 6 && (b.toString("ascii", 0, 6) === "GIF87a" || b.toString("ascii", 0, 6) === "GIF89a"),
  },
  "application/pdf": { ext: "pdf", check: (b) => b.length > 4 && b.toString("ascii", 0, 4) === "%PDF" },
};

export async function POST(request: Request) {
  const back = new URL("/admin/media", request.url);
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") {
    back.searchParams.set("error", "origin");
    return NextResponse.redirect(back);
  }
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "media.manage")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    back.searchParams.set("error", "file");
    return NextResponse.redirect(back);
  }
  const spec = TYPES[file.type];
  if (!spec || file.size <= 0 || file.size > 2_000_000) {
    back.searchParams.set("error", "type");
    return NextResponse.redirect(back);
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!spec.check(bytes)) {
    back.searchParams.set("error", "type");
    return NextResponse.redirect(back);
  }
  const filename = `${randomUUID()}.${spec.ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), bytes);
  const asset = await prisma.mediaAsset.create({
    data: {
      filename: file.name.slice(0, 120) || filename,
      mimeType: file.type,
      url: `/uploads/${filename}`,
      size: bytes.length,
      uploadedById: user.id,
    },
  });
  await audit({
    actorId: user.id,
    action: "media.create",
    entity: "MediaAsset",
    entityId: asset.id,
    meta: { filename },
  });
  back.searchParams.set("uploaded", "1");
  return NextResponse.redirect(back);
}
