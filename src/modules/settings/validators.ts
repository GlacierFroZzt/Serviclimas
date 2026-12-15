import { z } from "zod";
import { DEFAULT_BUSINESS_SETTINGS } from "./defaults";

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
  baseLat: z.coerce.number().min(-90).max(90).default(DEFAULT_BUSINESS_SETTINGS.baseLat),
  baseLng: z.coerce.number().min(-180).max(180).default(DEFAULT_BUSINESS_SETTINGS.baseLng),
  freeRadiusKm: z.coerce.number().min(0).max(200).default(DEFAULT_BUSINESS_SETTINGS.freeRadiusKm),
  maxCoverageKm: z.coerce.number().min(1).max(500).default(DEFAULT_BUSINESS_SETTINGS.maxCoverageKm),
  extraKmRateMxn: z.coerce.number().min(0).max(1000).default(25),
  b2bDiscountPercent: z.coerce.number().min(0).max(50).default(5),
  volumeDiscountMinQty: z.coerce.number().int().min(2).max(50).default(3),
  volumeDiscountPercent: z.coerce.number().min(0).max(50).default(10),
  bankName: z.string().trim().max(80).optional().default(""),
  bankAccountHolder: z.string().trim().max(120).optional().default(""),
  bankClabe: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine(
      (v) => v === "" || v.length === 18,
      "La CLABE interbancaria debe tener exactamente 18 dígitos"
    )
    .optional()
    .default(""),
  bankAccountNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length <= 20, "Máximo 20 dígitos")
    .optional()
    .default(""),
  depositPercent: z.coerce.number().min(0).max(100).default(30),
  paymentInstructions: z.string().trim().max(320).optional().default(""),
});

export type UpdateBusinessSettingsInput = z.infer<
  typeof updateBusinessSettingsSchema
>;
