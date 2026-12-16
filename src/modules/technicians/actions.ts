"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ORDER_STATUS_META } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin, requireTechnician } from "@/core/security/guards";
import { checkRateLimit } from "@/core/security/rate-limit";
import { toMoneyNumber, toMoneyString } from "@/core/utils/format";
import { recordAuditLog } from "@/modules/admin/audit";
import { users } from "@/modules/auth/schema";
import { syncCustomerUnitsOnOrderCompleted } from "@/modules/maintenance/service";
import { orderItems, orders, orderStatusHistory } from "@/modules/orders/schema";
import { canTransitionOrderStatus } from "@/modules/orders/state-machine";
import { derivePaymentStatus } from "@/modules/payments/summary";

export interface TechActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

const advanceStatusSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  nextStatus: z.enum(["en_camino", "en_proceso", "completado"]),
  note: z.string().trim().max(240).optional().default(""),
});

export async function technicianAdvanceStatusAction(
  formData: FormData
): Promise<void> {
  const actor = await requireTechnician();
  const rl = await checkRateLimit("mutation", `tech-status:${actor.id}`);
  if (!rl.allowed) return;

  const parsed = advanceStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    nextStatus: String(formData.get("nextStatus") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.success) return;

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, parsed.data.orderId))
      .limit(1);

    if (!existing) return;
    if (actor.role !== "admin" && existing.technicianId !== actor.id) {
      return;
    }
    if (!canTransitionOrderStatus(existing.status, parsed.data.nextStatus)) {
      return;
    }

    const isCompleting =
      parsed.data.nextStatus === "completado" && existing.status !== "completado";

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({
          status: parsed.data.nextStatus,
          completedAt: isCompleting
            ? existing.completedAt ?? new Date()
            : existing.completedAt,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, existing.id));

      await tx.insert(orderStatusHistory).values({
        orderId: existing.id,
        fromStatus: existing.status,
        toStatus: parsed.data.nextStatus,
        changedBy: actor.id,
        note:
          parsed.data.note ||
          `${actor.name} actualizó a: ${ORDER_STATUS_META[parsed.data.nextStatus].label}.`,
      });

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
      actorId: actor.id,
      action: "order.tech_status_changed",
      entity: "orders",
      entityId: String(existing.id),
      diff: { fromStatus: existing.status, toStatus: parsed.data.nextStatus },
    });

    revalidatePath("/tecnico");
    revalidatePath(`/tecnico/ordenes/${existing.id}`);
    revalidatePath(`/ordenes/${existing.id}`);
    revalidatePath(`/admin/ordenes/${existing.id}`);
    revalidatePath("/admin");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/ordenes");
    revalidatePath("/mis-equipos");
    revalidatePath(`/rastreo/${existing.trackingToken}`);
  } catch (err) {
    logger.error("tech_advance_status_failed", err, {
      actorId: actor.id,
      orderId: parsed.data.orderId,
    });
  }
}

const addExtraSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Describe el material extra").max(120),
  unitPriceMxn: z.coerce.number().positive("Precio debe ser mayor a 0").max(100000),
  quantity: z.coerce.number().int().min(1).max(100),
  clientAuthorized: z.literal(true, {
    error: "Confirma que el cliente autorizó este cargo adicional.",
  }),
});

export async function technicianAddExtraItemAction(
  _prev: TechActionState,
  formData: FormData
): Promise<TechActionState> {
  const actor = await requireTechnician();
  const rl = await checkRateLimit("mutation", `tech-extra:${actor.id}`);
  if (!rl.allowed) {
    return { status: "error", message: "Demasiados intentos. Espera un momento." };
  }

  const parsed = addExtraSchema.safeParse({
    orderId: formData.get("orderId"),
    name: String(formData.get("name") ?? ""),
    unitPriceMxn: formData.get("unitPriceMxn"),
    quantity: formData.get("quantity") ?? 1,
    clientAuthorized: formData.get("clientAuthorized") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Revisa los datos del material.",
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
    if (actor.role !== "admin" && existing.technicianId !== actor.id) {
      return { status: "error", message: "No tienes acceso a esta orden." };
    }
    if (existing.status === "completado" || existing.status === "cancelado") {
      return {
        status: "error",
        message: "No se pueden agregar extras a una orden cerrada.",
      };
    }

    const lineTotal = toMoneyNumber(parsed.data.unitPriceMxn * parsed.data.quantity);
    const nextExtras = toMoneyNumber(
      toMoneyNumber(existing.extrasSubtotalMxn) + lineTotal
    );
    const gross = toMoneyNumber(
      toMoneyNumber(existing.productsSubtotalMxn) +
        toMoneyNumber(existing.serviceSubtotalMxn) +
        nextExtras
    );
    const discount = toMoneyNumber(Math.min(gross, toMoneyNumber(existing.discountMxn)));
    const nextTotal = toMoneyNumber(Math.max(0, gross - discount));
    const paidMxn = toMoneyNumber(existing.depositPaidMxn);
    const nextPaymentStatus = derivePaymentStatus({ totalMxn: nextTotal, paidMxn });

    await db.transaction(async (tx) => {
      await tx.insert(orderItems).values({
        orderId: existing.id,
        itemType: "extra",
        name: parsed.data.name,
        unitPriceMxn: toMoneyString(parsed.data.unitPriceMxn),
        quantity: parsed.data.quantity,
        metadata: { addedInFieldBy: actor.id, clientAuthorized: true },
      });

      await tx
        .update(orders)
        .set({
          extrasSubtotalMxn: toMoneyString(nextExtras),
          totalMxn: toMoneyString(nextTotal),
          paymentStatus: nextPaymentStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, existing.id));

      await tx.insert(orderStatusHistory).values({
        orderId: existing.id,
        fromStatus: existing.status,
        toStatus: existing.status,
        changedBy: actor.id,
        note: `Material extra agregado en obra (autorizado por cliente): ${parsed.data.name} × ${parsed.data.quantity} (+$${lineTotal.toFixed(2)} MXN).`,
      });
    });

    await recordAuditLog({
      actorId: actor.id,
      action: "order.field_extra_added",
      entity: "orders",
      entityId: String(existing.id),
      diff: {
        name: parsed.data.name,
        quantity: parsed.data.quantity,
        unitPriceMxn: parsed.data.unitPriceMxn,
        fromTotal: existing.totalMxn,
        toTotal: toMoneyString(nextTotal),
      },
    });

    revalidatePath(`/tecnico/ordenes/${existing.id}`);
    revalidatePath(`/ordenes/${existing.id}`);
    revalidatePath(`/admin/ordenes/${existing.id}`);
    revalidatePath("/admin");

    return {
      status: "success",
      message: "Material extra agregado y saldo recalculado.",
    };
  } catch (err) {
    logger.error("tech_add_extra_failed", err, {
      actorId: actor.id,
      orderId: parsed.data.orderId,
    });
    return { status: "error", message: "No se pudo guardar el material extra." };
  }
}

const promoteTechSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido"),
});

export async function adminPromoteTechnicianAction(
  _prev: TechActionState,
  formData: FormData
): Promise<TechActionState> {
  const admin = await requireAdmin();
  const parsed = promoteTechSchema.safeParse({
    email: String(formData.get("email") ?? ""),
  });
  if (!parsed.success) {
    return { status: "error", message: "Ingresa un correo electrónico válido." };
  }

  try {
    const db = getDb();
    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    if (!target) {
      return {
        status: "error",
        message:
          "No encontramos una cuenta con ese correo. Pide al técnico que se registre primero en /registro.",
      };
    }
    if (target.id === admin.id || target.role === "admin") {
      return {
        status: "error",
        message:
          "Los administradores ya pueden abrir /tecnico sin cambiar su rol.",
      };
    }

    await db
      .update(users)
      .set({ role: "tecnico", isActive: true, updatedAt: new Date() })
      .where(eq(users.id, target.id));

    await recordAuditLog({
      actorId: admin.id,
      action: "user.promoted_technician",
      entity: "users",
      entityId: target.id,
      diff: { fromRole: target.role, toRole: "tecnico", email: target.email },
    });

    revalidatePath("/admin/tecnicos");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/clientes");

    return {
      status: "success",
      message: `${target.name} ahora tiene acceso al portal técnico.`,
    };
  } catch (err) {
    logger.error("promote_technician_failed", err, { adminId: admin.id });
    return { status: "error", message: "No se pudo actualizar el rol." };
  }
}

const toggleTechSchema = z.object({
  userId: z.string().uuid(),
  operation: z.enum(["toggle_active", "demote"]),
});

export async function adminUpdateTechnicianAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const parsed = toggleTechSchema.safeParse({
    userId: String(formData.get("userId") ?? ""),
    operation: String(formData.get("operation") ?? ""),
  });
  if (!parsed.success || parsed.data.userId === admin.id) return;

  try {
    const db = getDb();
    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);
    if (!target || target.role !== "tecnico") return;

    if (parsed.data.operation === "toggle_active") {
      const nextActive = !target.isActive;
      await db
        .update(users)
        .set({ isActive: nextActive, updatedAt: new Date() })
        .where(eq(users.id, target.id));
      await recordAuditLog({
        actorId: admin.id,
        action: "user.technician_availability",
        entity: "users",
        entityId: target.id,
        diff: { isActive: nextActive },
      });
    } else {
      await db
        .update(users)
        .set({ role: "particular", isActive: true, updatedAt: new Date() })
        .where(eq(users.id, target.id));
      await recordAuditLog({
        actorId: admin.id,
        action: "user.demoted_technician",
        entity: "users",
        entityId: target.id,
        diff: { fromRole: "tecnico", toRole: "particular" },
      });
    }

    revalidatePath("/admin/tecnicos");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/clientes");
  } catch (err) {
    logger.error("update_technician_failed", err, {
      adminId: admin.id,
      userId: parsed.data.userId,
    });
  }
}
