import { z } from "zod";
import { SCHEDULED_SLOTS } from "@/core/config/constants";

const extraEntrySchema = z.object({
  code: z.string().trim().min(1).max(60),
  quantity: z.coerce.number().int().min(1).max(50),
});

export const createQuoteSchema = z.object({
  serviceTypeId: z.string().uuid("Selecciona un tipo de servicio válido"),
  unitQuantity: z.coerce.number().int().min(1).max(20).default(1),
  productId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || z.string().uuid().safeParse(v).success,
      "Equipo seleccionado inválido"
    ),
  floorCode: z.string().trim().min(1, "Selecciona el piso de instalación"),
  electricalCode: z
    .string()
    .trim()
    .min(1, "Selecciona la preparación eléctrica"),
  mountCode: z.string().trim().min(1, "Selecciona la ubicación del condensador"),
  faultSymptom: z.string().trim().max(120).optional().default(""),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(30)
    .optional()
    .default(""),
  extrasJson: z
    .string()
    .optional()
    .default("[]")
    .transform((raw) => {
      try {
        const parsed = JSON.parse(raw);
        const res = z.array(extraEntrySchema).safeParse(parsed);
        return res.success ? res.data : [];
      } catch {
        return [];
      }
    }),
  address: z
    .string()
    .trim()
    .min(6, "Ingresa tu dirección completa")
    .max(240, "Máximo 240 caracteres"),
  additionalNotes: z
    .string()
    .trim()
    .max(300, "Máximo 300 caracteres")
    .optional()
    .default(""),
  lat: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number.parseFloat(v) : null))
    .refine(
      (v) => v === null || (Number.isFinite(v) && v >= -90 && v <= 90),
      "Latitud inválida"
    ),
  lng: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number.parseFloat(v) : null))
    .refine(
      (v) => v === null || (Number.isFinite(v) && v >= -180 && v <= 180),
      "Longitud inválida"
    ),
  scheduledDate: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v),
      "Fecha preferida inválida"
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
  requiresInvoice: z.boolean().optional().default(false),
  customerUnitId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || z.string().uuid().safeParse(v).success,
      "Equipo registrado inválido"
    ),
});

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
