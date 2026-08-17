import { z } from "zod";
import { capabilityScopeSchema } from "@/lib/auth/scopes";

const nullableUrl = z.union([z.url(), z.literal(""), z.null()]).transform((value) => value || null);

export const privateContactSchema = z.object({
  displayName: z.string().trim().min(1).max(120),
  phone: z.union([z.string().trim().max(40), z.null()]).transform((value) => value || null),
  email: z.union([z.email().max(254), z.literal(""), z.null()]).transform((value) => value || null),
  location: z.union([z.string().trim().max(160), z.null()]).transform((value) => value || null),
  signalUri: nullableUrl,
  whatsappUri: nullableUrl,
});

export type PrivateContact = z.infer<typeof privateContactSchema>;

export const cvExperienceSchema = z.object({
  organization: z.string().trim().min(1).max(160),
  role: z.string().trim().min(1).max(160),
  start: z.string().trim().min(1).max(40),
  end: z.string().trim().min(1).max(40),
  location: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(1200).optional(),
  highlights: z.array(z.string().trim().min(1).max(500)).max(12).default([]),
});

export const cvEducationSchema = z.object({
  institution: z.string().trim().min(1).max(160),
  qualification: z.string().trim().min(1).max(200),
  start: z.string().trim().max(40).optional(),
  end: z.string().trim().max(40),
  details: z.string().trim().max(600).optional(),
});

export const cvProjectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(800),
  url: z.url().optional(),
});

export const cvDocumentSchema = z.object({
  name: z.string().trim().min(1).max(120),
  headline: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(2400),
  experience: z.array(cvExperienceSchema).max(30).default([]),
  education: z.array(cvEducationSchema).max(20).default([]),
  skills: z.array(z.object({ category: z.string().trim().min(1).max(80), items: z.array(z.string().trim().min(1).max(80)).min(1).max(40) })).max(20).default([]),
  certifications: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  languages: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  projects: z.array(cvProjectSchema).max(20).default([]),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
});

export type CvDocument = z.infer<typeof cvDocumentSchema>;

export const createTokenSchema = z.object({
  label: z.string().trim().min(1).max(120),
  notes: z.string().trim().max(1000).optional().transform((value) => value || null),
  scopes: z.array(capabilityScopeSchema).min(1).max(8),
  expiresAt: z.iso.datetime({ offset: true }),
  maxRedemptions: z.number().int().min(1).max(10_000).nullable(),
});

export const unlockInputSchema = z.object({ code: z.string().trim().min(1).max(128) });

export const nfcRequestSchema = z.object({
  picc_data: z.string().regex(/^[0-9A-Fa-f]{32}$/),
  enc: z.string().regex(/^[0-9A-Fa-f]{32}$/),
  cmac: z.string().regex(/^[0-9A-Fa-f]{16}$/),
}).strict();
