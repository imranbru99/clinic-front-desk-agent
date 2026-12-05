import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter an email address.")
  .max(160, "That email is too long.")
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const nameSchema = z.string().trim().min(2, "Enter a name.").max(80, "That name is too long.");

export const noteSchema = z.string().trim().max(2000, "Keep this note under 2000 characters.");

export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  company: z.string().trim().max(80, "Organization name is too long."),
  subject: z.string().trim().min(4, "Add a subject.").max(140, "Subject is too long."),
  body: z.string().trim().min(20, "Tell us a little more, at least 20 characters.").max(5000, "That message is too long."),
});

export const profileSchema = z.object({
  name: nameSchema,
  phone: z.string().trim().max(30, "Phone number is too long."),
  timezone: z.string().trim().min(1, "Choose a timezone.").max(64),
  email: emailSchema,
});

export const roleNameSchema = z
  .string()
  .trim()
  .min(2, "Role name is too short.")
  .max(32)
  .regex(/^[A-Z][A-Z0-9_]*$/, "Use uppercase letters, numbers, and underscores. Start with a letter.");

export const postSchema = z.object({
  title: z.string().trim().min(6, "Title is too short.").max(140),
  slug: z.string().trim().max(80),
  excerpt: z.string().trim().min(20, "Excerpt should be at least 20 characters.").max(280),
  content: z.string().trim().min(40, "Write a fuller post.").max(20000),
  published: z.boolean(),
});

export const providerSchema = z.object({
  name: z.string().trim().min(3, "Enter the provider name.").max(80),
  specialty: z.string().trim().min(2, "Enter a specialty.").max(80),
  active: z.boolean(),
});

export const reasonSchema = z.object({
  name: z.string().trim().min(3, "Name the visit reason.").max(80),
  durationMin: z.number().int().min(5, "Duration must be at least 5 minutes.").max(240, "Duration must be 240 minutes or less."),
  active: z.boolean(),
});
