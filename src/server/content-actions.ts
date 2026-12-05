"use server";

import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith, requireUser } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { checked, field, firstIssue } from "@/lib/form";
import { slugify } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { revalidateClinic } from "@/lib/revalidate";
import { saveSetting } from "@/lib/settings";
import { isTimeZone } from "@/lib/time";
import { contactSchema, postSchema } from "@/lib/validators";

export async function contactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (field(formData, "website")) return { ok: "Message received. We will reply from the front desk." };
  const parsed = contactSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    company: field(formData, "company"),
    subject: field(formData, "subject"),
    body: field(formData, "body"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.contactMessage.count({
    where: { email: parsed.data.email, createdAt: { gte: since } },
  });
  if (recent >= 5) return { error: "You have sent several messages. Please wait an hour." };
  await prisma.contactMessage.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      company: parsed.data.company || null,
      subject: parsed.data.subject,
      body: parsed.data.body,
    },
  });
  await audit({ action: "contact.create", entity: "ContactMessage", meta: { email: parsed.data.email } });
  revalidateClinic();
  return { ok: "Message received. A person at the clinic will read it. This form is not for urgent symptoms." };
}

export async function deleteMessageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("messages.read");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.contactMessage.delete({ where: { id } }).catch(() => null);
  await audit({ actorId: gate.user.id, action: "contact.delete", entity: "ContactMessage", entityId: id });
  revalidateClinic();
  return { ok: "Message removed." };
}

export async function savePostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("blog.manage");
  if (!gate.user) return { error: gate.error };
  const parsed = postSchema.safeParse({
    title: field(formData, "title"),
    slug: field(formData, "slug"),
    excerpt: field(formData, "excerpt"),
    content: field(formData, "content"),
    published: checked(formData, "published"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug) return { error: "Add a slug made of letters and numbers." };
  const id = field(formData, "id");
  const publishedAt = parsed.data.published ? new Date() : null;
  try {
    if (id) {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing) return { error: "Post not found." };
      await prisma.blogPost.update({
        where: { id },
        data: {
          ...parsed.data,
          slug,
          publishedAt: parsed.data.published ? existing.publishedAt ?? publishedAt : null,
        },
      });
      await audit({ actorId: gate.user.id, action: "blog.update", entity: "BlogPost", entityId: id });
    } else {
      const created = await prisma.blogPost.create({
        data: { ...parsed.data, slug, publishedAt },
      });
      await audit({ actorId: gate.user.id, action: "blog.create", entity: "BlogPost", entityId: created.id });
      revalidateClinic();
      redirect(`/admin/blog/${created.id}`);
    }
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error && String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    return { error: dbError(error, "Could not save that post.") };
  }
  revalidateClinic();
  return { ok: "Post saved." };
}

export async function deletePostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("blog.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.blogPost.delete({ where: { id } }).catch(() => null);
  await audit({ actorId: gate.user.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  revalidateClinic();
  redirect("/admin/blog");
}

export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const clinicTimezone = field(formData, "clinicTimezone").trim();
  if (!isTimeZone(clinicTimezone)) return { error: "Enter a valid IANA timezone, such as America/Chicago." };
  const clinicName = field(formData, "clinicName").trim();
  const supportEmail = field(formData, "supportEmail").trim();
  const productName = field(formData, "productName").trim();
  const clinicPhone = field(formData, "clinicPhone").trim();
  const clinicHours = field(formData, "clinicHours").trim();
  if (clinicName.length < 2 || productName.length < 2) return { error: "Name the clinic and the product." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) return { error: "Enter a contact email." };
  await Promise.all([
    saveSetting("remindersEnabled", checked(formData, "remindersEnabled") ? "true" : "false"),
    saveSetting("clinicTimezone", clinicTimezone),
    saveSetting("clinicName", clinicName.slice(0, 80)),
    saveSetting("supportEmail", supportEmail.slice(0, 160)),
    saveSetting("productName", productName.slice(0, 80)),
    saveSetting("clinicPhone", clinicPhone.slice(0, 40)),
    saveSetting("clinicHours", clinicHours.slice(0, 80)),
  ]);
  await audit({
    actorId: gate.user.id,
    action: "settings.update",
    entity: "Setting",
    meta: { remindersEnabled: checked(formData, "remindersEnabled") },
  });
  revalidateClinic();
  return { ok: "Settings saved." };
}

export async function saveTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const name = field(formData, "name").trim();
  const role = field(formData, "role").trim();
  const company = field(formData, "company").trim();
  const quote = field(formData, "quote").trim();
  if (name.length < 2 || role.length < 2 || company.length < 2 || quote.length < 12) {
    return { error: "Add a name, role, organization, and a full quote." };
  }
  const data = {
    name: name.slice(0, 80),
    role: role.slice(0, 80),
    company: company.slice(0, 80),
    quote: quote.slice(0, 500),
    published: checked(formData, "published"),
    sortOrder: Number(field(formData, "sortOrder")) || 0,
  };
  const id = field(formData, "id");
  try {
    if (id) await prisma.testimonial.update({ where: { id }, data });
    else await prisma.testimonial.create({ data });
  } catch (error) {
    return { error: dbError(error, "Could not save that quote.") };
  }
  await audit({ actorId: gate.user.id, action: "testimonial.save", entity: "Testimonial", entityId: id || name });
  revalidateClinic();
  return { ok: "Quote saved." };
}

export async function deleteTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.testimonial.delete({ where: { id } }).catch(() => null);
  revalidateClinic();
  return { ok: "Quote removed." };
}

export async function savePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const name = field(formData, "name").trim();
  const description = field(formData, "description").trim();
  const priceCents = Number(field(formData, "priceCents"));
  const features = field(formData, "features")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (name.length < 2 || description.length < 8) return { error: "Name the plan and describe it." };
  if (!Number.isInteger(priceCents) || priceCents < 0 || priceCents > 1_000_000) {
    return { error: "Enter a price in cents, from 0 to 1000000." };
  }
  const data = {
    name: name.slice(0, 40),
    description: description.slice(0, 240),
    priceCents,
    interval: "month",
    features: JSON.stringify(features),
    highlighted: checked(formData, "highlighted"),
    sortOrder: Number(field(formData, "sortOrder")) || 0,
  };
  const id = field(formData, "id");
  try {
    if (id) await prisma.pricingPlan.update({ where: { id }, data });
    else await prisma.pricingPlan.create({ data });
  } catch (error) {
    return { error: dbError(error, "Could not save that plan.") };
  }
  await audit({ actorId: gate.user.id, action: "plan.save", entity: "PricingPlan", entityId: id || name });
  revalidateClinic();
  return { ok: "Plan saved." };
}

export async function deletePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } }).catch(() => null);
  revalidateClinic();
  return { ok: "Plan removed." };
}

export async function markReadAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = field(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });
  revalidateClinic();
  return { ok: "Marked read." };
}

export async function markAllReadAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  revalidateClinic();
  return { ok: "All notifications marked read." };
}
