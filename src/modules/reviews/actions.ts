"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin } from "@/core/security/guards";
import { checkRateLimit } from "@/core/security/rate-limit";
import { recordAuditLog } from "@/modules/admin/audit";
import { getCurrentAppUser } from "@/modules/auth/service";
import { reviews } from "./schema";
import { createReviewSchema, moderateReviewSchema } from "./validators";

export interface ReviewActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createReviewAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  const rl = await checkRateLimit("review");
  if (!rl.allowed) {
    return {
      status: "error",
      message: "Has enviado varias reseñas recientemente. Intenta en unos minutos.",
    };
  }

  const parsed = createReviewSchema.safeParse({
    authorName: String(formData.get("authorName") ?? ""),
    rating: formData.get("rating"),
    comment: String(formData.get("comment") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Por favor completa correctamente tu reseña.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const user = await getCurrentAppUser().catch(() => null);
    const db = getDb();

    await db.insert(reviews).values({
      userId: user?.id ?? null,
      authorName: parsed.data.authorName,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      status: "pending",
      isVerified: Boolean(user),
    });

    revalidatePath("/admin");
    revalidatePath("/admin/resenas");

    return {
      status: "success",
      message:
        "¡Gracias por tu opinión! Tu reseña quedó pendiente de revisión y se publicará en breve.",
    };
  } catch (err) {
    logger.error("review_create_failed", err);
    return {
      status: "error",
      message: "No pudimos guardar tu reseña. Intenta de nuevo.",
    };
  }
}

export async function moderateReviewAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const parsed = moderateReviewSchema.safeParse({
    reviewId: String(formData.get("reviewId") ?? ""),
    decision: String(formData.get("decision") ?? ""),
  });

  if (!parsed.success) {
    return;
  }

  const db = getDb();
  const { reviewId, decision } = parsed.data;

  try {
    if (decision === "delete") {
      await db.delete(reviews).where(eq(reviews.id, reviewId));
    } else {
      await db
        .update(reviews)
        .set({ status: decision, updatedAt: new Date() })
        .where(eq(reviews.id, reviewId));
    }

    await recordAuditLog({
      actorId: admin.id,
      action: `review.${decision}`,
      entity: "reviews",
      entityId: reviewId,
    });

    revalidatePath("/");
    revalidatePath("/resenas");
    revalidatePath("/admin");
    revalidatePath("/admin/resenas");
  } catch (err) {
    logger.error("review_moderate_failed", err, {
      adminId: admin.id,
      reviewId,
      decision,
    });
  }
}
