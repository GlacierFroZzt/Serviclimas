"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, type AppDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin } from "@/core/security/guards";
import { formatMxn, toMoneyNumber, toMoneyString } from "@/core/utils/format";
import { recordAuditLog } from "@/modules/admin/audit";
import { orders, orderStatusHistory } from "@/modules/orders/schema";
import { payments } from "./schema";
import { derivePaymentStatus } from "./summary";

export interface PaymentActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

const reviewPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  decision: z.enum(["succeeded", "failed", "refunded"]),
  reviewNote: z.string().trim().max(240).optional().default(""),
});

const manualPaymentSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  provider: z.enum(["cash", "transfer"]),
  amountMxn: z.coerce.number().positive("Ingresa un monto mayor a 0").max(500000),
  reference: z.string().trim().max(80).optional().default(""),
  reviewNote: z.string().trim().max(240).optional().default(""),
});

type Tx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

async function recalculateOrderPayments(tx: Tx, orderId: number) {
  const [order] = await tx
    .select({
      id: orders.id,
      status: orders.status,
      totalMxn: orders.totalMxn,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) return null;

  const all = await tx
    .select({ amountMxn: payments.amountMxn, status: payments.status })
    .from(payments)
    .where(eq(payments.orderId, orderId));

  let paidMxn = 0;
  let hasRefunded = false;
  for (const p of all) {
    if (p.status === "succeeded") {
      paidMxn = toMoneyNumber(paidMxn + toMoneyNumber(p.amountMxn));
    } else if (p.status === "refunded") {
      hasRefunded = true;
    }
  }

  const nextPaymentStatus = derivePaymentStatus({
    totalMxn: toMoneyNumber(order.totalMxn),
    paidMxn,
    hasRefunded,
  });

  await tx
    .update(orders)
    .set({
      depositPaidMxn: toMoneyString(paidMxn),
      paymentStatus: nextPaymentStatus,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, orderId));

  return { order, paidMxn, nextPaymentStatus };
}

export async function reviewPaymentAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = reviewPaymentSchema.safeParse({
    paymentId: String(formData.get("paymentId") ?? ""),
    decision: String(formData.get("decision") ?? ""),
    reviewNote: String(formData.get("reviewNote") ?? ""),
  });
  if (!parsed.success) return;

  try {
    const db = getDb();
    const orderId = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(payments)
        .where(eq(payments.id, parsed.data.paymentId))
        .limit(1);
      if (!existing) return null;

      await tx
        .update(payments)
        .set({
          status: parsed.data.decision,
          reviewedBy: admin.id,
          reviewedAt: new Date(),
          reviewNote: parsed.data.reviewNote || null,
        })
        .where(eq(payments.id, existing.id));

      const recalc = await recalculateOrderPayments(tx, existing.orderId);

      if (recalc && parsed.data.decision === "succeeded") {
        await tx.insert(orderStatusHistory).values({
          orderId: existing.orderId,
          fromStatus: recalc.order.status,
          toStatus: recalc.order.status,
          changedBy: admin.id,
          note: `Pago de ${formatMxn(existing.amountMxn)} confirmado (${
            existing.provider === "transfer" ? "SPEI" : "Efectivo"
          }).`,
        });
      }

      return existing.orderId;
    });

    if (orderId) {
      await recordAuditLog({
        actorId: admin.id,
        action: `payment.${parsed.data.decision}`,
        entity: "payments",
        entityId: parsed.data.paymentId,
        diff: { orderId, reviewNote: parsed.data.reviewNote },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/pagos");
      revalidatePath(`/admin/ordenes/${orderId}`);
      revalidatePath(`/ordenes/${orderId}`);
      revalidatePath("/perfil");
    }
  } catch (err) {
    logger.error("payment_review_failed", err);
  }
}

export async function recordManualPaymentAction(
  _prev: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const admin = await requireAdmin();
  const parsed = manualPaymentSchema.safeParse({
    orderId: formData.get("orderId"),
    provider: String(formData.get("provider") ?? "cash"),
    amountMxn: formData.get("amountMxn"),
    reference: String(formData.get("reference") ?? ""),
    reviewNote: String(formData.get("reviewNote") ?? ""),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Revisa los datos del pago.",
    };
  }

  try {
    const db = getDb();
    await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(payments)
        .values({
          orderId: parsed.data.orderId,
          provider: parsed.data.provider,
          amountMxn: toMoneyString(parsed.data.amountMxn),
          reference: parsed.data.reference,
          status: "succeeded",
          submittedBy: admin.id,
          reviewedBy: admin.id,
          reviewedAt: new Date(),
          reviewNote:
            parsed.data.reviewNote ||
            (parsed.data.provider === "cash"
              ? "Cobro en efectivo registrado por administración."
              : "Transferencia registrada por administración."),
        })
        .returning({ id: payments.id });

      const recalc = await recalculateOrderPayments(tx, parsed.data.orderId);
      if (recalc) {
        await tx.insert(orderStatusHistory).values({
          orderId: parsed.data.orderId,
          fromStatus: recalc.order.status,
          toStatus: recalc.order.status,
          changedBy: admin.id,
          note: `Abono manual de ${formatMxn(parsed.data.amountMxn)} (${
            parsed.data.provider === "cash" ? "Efectivo" : "SPEI"
          }).`,
        });
      }

      if (inserted) {
        await recordAuditLog({
          actorId: admin.id,
          action: "payment.manual_recorded",
          entity: "payments",
          entityId: inserted.id,
          diff: {
            orderId: parsed.data.orderId,
            provider: parsed.data.provider,
            amountMxn: parsed.data.amountMxn,
          },
        });
      }
    });

    revalidatePath("/admin");
    revalidatePath("/admin/pagos");
    revalidatePath(`/admin/ordenes/${parsed.data.orderId}`);
    revalidatePath(`/ordenes/${parsed.data.orderId}`);
    revalidatePath("/perfil");

    return {
      status: "success",
      message: `Pago de ${formatMxn(parsed.data.amountMxn)} registrado correctamente.`,
    };
  } catch (err) {
    logger.error("manual_payment_failed", err);
    return { status: "error", message: "No se pudo registrar el pago." };
  }
}
