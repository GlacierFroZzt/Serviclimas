"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin } from "@/core/security/guards";
import { verifyNotBot } from "@/core/security/botid";
import { checkRateLimit } from "@/core/security/rate-limit";
import { recordAuditLog } from "@/modules/admin/audit";
import { getCurrentAppUser } from "@/modules/auth/service";
import { orders } from "@/modules/orders/schema";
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
  const isHuman = await verifyNotBot("create_review");
  if (!isHuman) {
    return {
      status: "error",
      message: "No pudimos verificar tu solicitud. Recarga la página e intenta de nuevo.",
    };
  }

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
    orderToken: String(formData.get("orderToken") ?? ""),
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

    let linkedOrderId: number | null = null;
    let linkedUserId: string | null = user?.id ?? null;
    let isVerified = Boolean(user);

    if (parsed.data.orderToken.length >= 16) {
      const [order] = await db
        .select({
          id: orders.id,
          status: orders.status,
          customerId: orders.customerId,
        })
        .from(orders)
        .where(eq(orders.trackingToken, parsed.data.orderToken))
        .limit(1);

      if (!order || order.status !== "completado") {
        return {
          status: "error",
          message:
            "Este enlace de reseña verificada no corresponde a una orden completada.",
        };
      }

      const [existingReview] = await db
        .select({ id: reviews.id })
        .from(reviews)
        .where(eq(reviews.orderId, order.id))
        .limit(1);

      if (existingReview) {
        return {
          status: "error",
          message: "Ya registramos una reseña verificada para esta orden. ¡Gracias!",
        };
      }

      linkedOrderId = order.id;
      linkedUserId = order.customerId;
      isVerified = true;
    }

    await db.insert(reviews).values({
      userId: linkedUserId,
      orderId: linkedOrderId,
      authorName: parsed.data.authorName,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      status: "pending",
      isVerified,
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
