import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .max(200)
  .refine(
    (val) => val === "" || /^https?:\/\//i.test(val),
    "Debe iniciar con https:// o http://"
  );

export const updateBusinessSettingsSchema = z.object({
  businessName: z.string().trim().min(2, "Mínimo 2 caracteres").max(60),
  city: z.string().trim().min(2, "Mínimo 2 caracteres").max(80),
  whatsappPhone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine(
      (v) => v.length >= 10 && v.length <= 15,
      "Ingresa entre 10 y 15 dígitos (incluye 52 para México)"
    ),
  contactEmail: z.string().trim().email("Correo electrónico inválido").max(120),
  baseAddress: z.string().trim().min(4, "Mínimo 4 caracteres").max(200),
  businessHours: z.string().trim().min(4, "Mínimo 4 caracteres").max(120),
  instagramUrl: optionalUrl.default(""),
  facebookUrl: optionalUrl.default(""),
});

export type UpdateBusinessSettingsInput = z.infer<
  typeof updateBusinessSettingsSchema
>;
