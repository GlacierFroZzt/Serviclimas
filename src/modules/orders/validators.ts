import { z } from "zod";
import { ORDER_STATUSES, SCHEDULED_SLOTS } from "@/core/config/constants";

export const cancelOrderSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  reason: z
    .string()
    .trim()
    .max(250, "Máximo 250 caracteres")
    .optional()
    .default(""),
});

export const adminUpdateOrderSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  status: z.enum(ORDER_STATUSES),
  scheduledDate: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v),
      "Fecha inválida (usa YYYY-MM-DD)"
    ),
  scheduledSlot: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || (SCHEDULED_SLOTS as readonly string[]).includes(v),
      "Bloque horario inválido"
    ),
  technicianId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || z.string().uuid().safeParse(v).success,
      "Técnico inválido"
    ),
  serviceSubtotalMxn: z.coerce.number().min(0, "No puede ser negativo").max(500000),
  extrasSubtotalMxn: z.coerce.number().min(0, "No puede ser negativo").max(500000),
  discountMxn: z.coerce.number().min(0, "No puede ser negativo").max(500000),
  internalNotes: z.string().trim().max(500).optional().default(""),
  statusNote: z.string().trim().max(240).optional().default(""),
});
