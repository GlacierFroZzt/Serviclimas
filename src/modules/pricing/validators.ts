import { z } from "zod";

export const updateServiceTypeSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(320),
  basePriceMxn: z.coerce.number().min(0).max(200000),
  estimatedMinutes: z.coerce.number().int().min(15).max(720),
  isActive: z.boolean(),
});

export const updatePricingRuleSchema = z.object({
  id: z.string().uuid(),
  label: z.string().trim().min(2).max(140),
  amountMxn: z.coerce.number().min(0).max(100000),
  isActive: z.boolean(),
});

export const createExtraRuleSchema = z.object({
  label: z.string().trim().min(3, "Mínimo 3 caracteres").max(120),
  helperText: z.string().trim().max(180).optional().default(""),
  amountMxn: z.coerce.number().min(0).max(100000),
});

export const createCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, "Mínimo 3 caracteres")
      .max(30, "Máximo 30 caracteres")
      .regex(/^[A-Z0-9_-]+$/, "Solo letras, números, guion y guion bajo"),
    description: z.string().trim().max(140).optional().default(""),
    discountType: z.enum(["fixed", "percent"]),
    value: z.coerce.number().positive("Debe ser mayor a 0"),
    minOrderMxn: z.coerce.number().min(0).default(0),
    maxUses: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? Number.parseInt(v, 10) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v > 0), "Debe ser entero positivo"),
    expiresAt: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v && v.length > 0 ? new Date(`${v}T23:59:59-06:00`) : null))
      .refine((v) => v === null || !Number.isNaN(v.getTime()), "Fecha inválida"),
  })
  .refine((d) => d.discountType !== "percent" || d.value <= 80, {
    message: "Un descuento porcentual no puede superar el 80%",
    path: ["value"],
  });
