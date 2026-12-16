import { z } from "zod";

export const createReviewSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre o apodo")
    .max(60, "Máximo 60 caracteres"),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(10, "Cuéntanos un poco más (mínimo 10 caracteres)")
    .max(400, "Máximo 400 caracteres"),
  orderToken: z.string().trim().max(100).optional().default(""),
});

export const moderateReviewSchema = z.object({
  reviewId: z.string().uuid("Identificador de reseña inválido"),
  decision: z.enum(["approved", "rejected", "pending", "delete"]),
});
