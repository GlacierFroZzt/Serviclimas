import { z } from "zod";

export const createQuoteSchema = z.object({
  serviceTypeId: z.string().uuid("Selecciona un tipo de servicio válido"),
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
});

export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
