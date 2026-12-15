import { z } from "zod";

export const upsertProductSchema = z.object({
  id: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Ingresa un slug válido")
    .max(80)
    .regex(/^[a-z0-9-]+$/, "El slug solo puede tener letras minúsculas, números y guiones"),
  brand: z.string().trim().min(2, "Ingresa la marca").max(50),
  name: z.string().trim().min(3, "Ingresa el nombre del equipo").max(120),
  tonnage: z.coerce.number().min(0.5).max(10),
  btu: z.coerce.number().int().min(6000).max(120000),
  voltage: z.enum(["110V", "220V"]),
  isInverter: z.boolean(),
  mode: z.enum(["solo_frio", "frio_calor"]),
  badge: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  description: z.string().trim().min(10, "Describe brevemente el equipo").max(600),
  priceMxn: z.coerce.number().positive("El precio debe ser mayor a 0").max(500000),
  compareAtPriceMxn: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? Number.parseFloat(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v > 0), "Precio anterior inválido"),
  stock: z.coerce.number().int().min(0).max(9999),
  imageUrl: z
    .string()
    .trim()
    .min(1, "Sube o selecciona una imagen")
    .refine(
      (v) => v.startsWith("/img/") || /^https:\/\/.+\.public\.blob\.vercel-storage\.com\//.test(v),
      "La imagen debe subirse a Vercel Blob o pertenecer a /img/"
    ),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(10),
});
