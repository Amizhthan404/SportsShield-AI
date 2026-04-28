import { z } from 'zod';

export const signupSchema = z.object({
  orgName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  plan: z.enum(['starter', 'pro', 'enterprise']).default('starter'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const assetUploadSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'audio/mpeg', 'audio/wav']),
  fileBase64: z.string().min(1),
  tags: z.array(z.string()).optional().default([]),
});

export const portalLoginSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  gdprConsent: z.boolean().refine((v) => v === true, { message: 'GDPR consent is required' }),
  orgId: z.string().min(1),
});

export const threatFlagSchema = z.object({
  notes: z.string().optional(),
  reason: z.enum(['false_positive', 'low_confidence', 'already_resolved']),
});

export const dmcaCreateSchema = z.object({
  threatId: z.string().min(1),
  contactEmail: z.string().email(),
  senderName: z.string().min(2).max(200),
});

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  status: z.string().optional(),
  platform: z.string().optional(),
});

export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const messages = result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ');
    const err = new Error(`Validation error: ${messages}`) as Error & { statusCode: number };
    err.statusCode = 400;
    throw err;
  }
  return result.data;
}
