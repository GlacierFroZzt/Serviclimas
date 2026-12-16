"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { ScheduledSlot } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin, requireUser } from "@/core/security/guards";
import { checkRateLimit } from "@/core/security/rate-limit";
import { toMoneyNumber, toMoneyString } from "@/core/utils/format";
import { recordAuditLog } from "@/modules/admin/audit";
import { syncCustomerUnitsOnOrderCompleted } from "@/modules/maintenance/service";
import { derivePaymentStatus } from "@/modules/payments/summary";
import { orders, orderStatusHistory } from "./schema";
import {
  canClientCancelOrder,
  canTransitionOrderStatus,
} from "./state-machine";
import { adminUpdateOrderSchema, cancelOrderSchema } from "./validators";

export interface OrderActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function cancelOwnOrderAction(
  _prev: OrderActionState,
  formData: FormData
): Promise<OrderActionState> {
  const user = await requireUser();

  const rl = await checkRateLimit("mutation", `cancel:${user.id}`);
  if (!rl.allowed) {
    return { status: "error", message: "Demasiados intentos. Espera un momento." };
  }

  const parsed = cancelOrderSchema.safeParse({
    orderId: formData.get("orderId"),
    reason: String(formData.get("reason") ?? ""),
  });

  if (!parsed.success) {
    return { status: "error", message: "Datos de cancelación inválidos." };
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(orders)
      .where(
        and(eq(orders.id, parsed.data.orderId), eq(orders.customerId, user.id))
      )
      .limit(1);

    if (!existing) {
      return { status: "error", message: "No encontramos esa solicitud." };
    }

    if (!canClientCancelOrder(existing.status)) {
      return {
        status: "error",
        message:
          "Solo puedes cancelar solicitudes en estado Pendiente o Cotizado. Contáctanos por WhatsApp si necesitas reprogramar.",
      };
    }

    const reasonText = parsed.data.reason || "Cancelada por el cliente.";

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({
          status: "cancelado",
          cancellationReason: reasonText,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, existing.id));

      await tx.insert(orderStatusHistory).values({
        orderId: existing.id,
        fromStatus: existing.status,
        toStatus: "cancelado",
        changedBy: user.id,
        note: reasonText,
      });
    });

    revalidatePath("/perfil");
    revalidatePath(`/ordenes/${existing.id}`);
    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");

    return {
      status: "success",
      message: "Tu solicitud fue cancelada correctamente.",
    };
  } catch (err) {
    logger.error("order_cancel_failed", err, {
      userId: user.id,
      orderId: parsed.data.orderId,
    });
    return {
      status: "error",
      message: "No se pudo cancelar la solicitud. Intenta nuevamente.",
    };
  }
}

export async function adminUpdateOrderAction(
  _prev: OrderActionState,
  formData: FormData
): Promise<OrderActionState> {
  const admin = await requireAdmin();

  const parsed = adminUpdateOrderSchema.safeParse({
    orderId: formData.get("orderId"),
    status: String(formData.get("status") ?? ""),
    scheduledDate: String(formData.get("scheduledDate") ?? ""),
    scheduledSlot: String(formData.get("scheduledSlot") ?? ""),
    technicianId: String(formData.get("technicianId") ?? ""),
    serviceSubtotalMxn: formData.get("serviceSubtotalMxn"),
    extrasSubtotalMxn: formData.get("extrasSubtotalMxn"),
    discountMxn: formData.get("discountMxn"),
    internalNotes: String(formData.get("internalNotes") ?? ""),
    statusNote: String(formData.get("statusNote") ?? ""),
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      status: "error",
      message: firstIssue ?? "Revisa los campos del formulario.",
    };
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, parsed.data.orderId))
      .limit(1);

    if (!existing) {
      return { status: "error", message: "Orden no encontrada." };
    }

    if (!canTransitionOrderStatus(existing.status, parsed.data.status)) {
      return {
        status: "error",
        message: `No se permite cambiar de "${existing.status}" a "${parsed.data.status}".`,
      };
    }

    const productsSubtotal = toMoneyNumber(existing.productsSubtotalMxn);
    const serviceSubtotal = toMoneyNumber(parsed.data.serviceSubtotalMxn);
    const extrasSubtotal = toMoneyNumber(parsed.data.extrasSubtotalMxn);
    const gross = toMoneyNumber(productsSubtotal + serviceSubtotal + extrasSubtotal);
    const discount = toMoneyNumber(Math.min(gross, parsed.data.discountMxn));
    const total = toMoneyNumber(Math.max(0, gross - discount));
    const paidMxn = toMoneyNumber(existing.depositPaidMxn);
    const nextPaymentStatus =
      existing.paymentStatus === "refunded" && paidMxn <= 0
        ? "refunded"
        : derivePaymentStatus({ totalMxn: total, paidMxn });

    const statusChanged = existing.status !== parsed.data.status;
    const isCompleting =
      parsed.data.status === "completado" && existing.status !== "completado";

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({
          status: parsed.data.status,
          paymentStatus: nextPaymentStatus,
          scheduledDate: parsed.data.scheduledDate,
          scheduledSlot: parsed.data.scheduledSlot as ScheduledSlot | null,
          technicianId: parsed.data.technicianId,
          completedAt: isCompleting
            ? existing.completedAt ?? new Date()
            : existing.completedAt,
          serviceSubtotalMxn: toMoneyString(serviceSubtotal),
          extrasSubtotalMxn: toMoneyString(extrasSubtotal),
          discountMxn: toMoneyString(discount),
          totalMxn: toMoneyString(total),
          internalNotes: parsed.data.internalNotes || null,
          cancellationReason:
            parsed.data.status === "cancelado" && !existing.cancellationReason
              ? parsed.data.statusNote || "Cancelada por administración."
              : existing.cancellationReason,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, existing.id));

      if (statusChanged || parsed.data.statusNote) {
        await tx.insert(orderStatusHistory).values({
          orderId: existing.id,
          fromStatus: existing.status,
          toStatus: parsed.data.status,
          changedBy: admin.id,
          note:
            parsed.data.statusNote ||
            (statusChanged
              ? `Estatus actualizado a ${parsed.data.status}.`
              : null),
        });
      }

      if (isCompleting) {
        await syncCustomerUnitsOnOrderCompleted(tx, {
          orderId: existing.id,
          customerId: existing.customerId,
          serviceTypeId: existing.serviceTypeId,
          unitQuantity: existing.unitQuantity,
          siteSpecs: existing.siteSpecs,
        });
      }
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "order.updated",
      entity: "orders",
      entityId: String(existing.id),
      diff: {
        fromStatus: existing.status,
        toStatus: parsed.data.status,
        fromTotal: existing.totalMxn,
        toTotal: toMoneyString(total),
        scheduledDate: parsed.data.scheduledDate,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");
    revalidatePath("/admin/agenda");
    revalidatePath(`/admin/ordenes/${existing.id}`);
    revalidatePath("/perfil");
    revalidatePath(`/ordenes/${existing.id}`);
    revalidatePath("/mis-equipos");
    revalidatePath("/tecnico");

    return {
      status: "success",
      message: "La orden fue actualizada correctamente.",
    };
  } catch (err) {
    logger.error("admin_order_update_failed", err, {
      adminId: admin.id,
      orderId: parsed.data.orderId,
    });
    return {
      status: "error",
      message: "Ocurrió un error al actualizar la orden.",
    };
  }
}
