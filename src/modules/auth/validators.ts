import { z } from "zod";
import { SAT_CFDI_USES, SAT_FISCAL_REGIMES } from "@/core/config/constants";

const VALID_REGIMES = new Set<string>(SAT_FISCAL_REGIMES.map((r) => r.code));
const VALID_CFDI_USES = new Set<string>(SAT_CFDI_USES.map((u) => u.code));

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Ingresa tu nombre completo")
      .max(80, "Máximo 80 caracteres"),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/\D/g, ""))
      .refine(
        (v) => v.length === 0 || (v.length >= 10 && v.length <= 15),
        "Ingresa un teléfono de 10 dígitos"
      ),
    accountType: z.enum(["particular", "empresa"]),
    companyName: z.string().trim().max(120).optional().default(""),
    rfc: z
      .string()
      .trim()
      .toUpperCase()
      .max(13)
      .refine(
        (v) => v === "" || /^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/.test(v),
        "Formato de RFC inválido (12 o 13 caracteres)"
      )
      .optional()
      .default(""),
    fiscalRegime: z
      .string()
      .trim()
      .refine((v) => v === "" || VALID_REGIMES.has(v), "Régimen fiscal inválido")
      .optional()
      .default(""),
    fiscalZipCode: z
      .string()
      .trim()
      .transform((v) => v.replace(/\D/g, ""))
      .refine(
        (v) => v === "" || v.length === 5,
        "El código postal fiscal debe tener 5 dígitos"
      )
      .optional()
      .default(""),
    cfdiUse: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === "" || VALID_CFDI_USES.has(v), "Uso CFDI inválido")
      .optional()
      .default(""),
    billingEmail: z
      .string()
      .trim()
      .max(120)
      .refine(
        (v) => v === "" || z.string().email().safeParse(v).success,
        "Correo de facturación inválido"
      )
      .optional()
      .default(""),
    defaultAddress: z.string().trim().max(220).optional().default(""),
  })
  .refine(
    (data) => data.accountType !== "empresa" || data.companyName.length >= 2,
    {
      message: "Indica el nombre o razón social de tu empresa",
      path: ["companyName"],
    }
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
