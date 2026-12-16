"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SCHEDULED_SLOTS, type ScheduledSlot } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin } from "@/core/security/guards";
import { recordAuditLog } from "@/modules/admin/audit";
import { users } from "@/modules/auth/schema";
import { orders, orderStatusHistory } from "@/modules/orders/schema";

const assignScheduleSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  scheduledDate: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v),
      "Fecha inválida"
    ),
  scheduledSlot: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || (SCHEDULED_SLOTS as readonly string[]).includes(v),
      "Bloque inválido"
    ),
  technicianId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || z.string().uuid().safeParse(v).success,
      "Técnico inválido"
    ),
  promoteToScheduled: z.boolean().optional().default(true),
});

export async function assignOrderScheduleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();

  const parsed = assignScheduleSchema.safeParse({
    orderId: formData.get("orderId"),
    scheduledDate: String(formData.get("scheduledDate") ?? ""),
    scheduledSlot: String(formData.get("scheduledSlot") ?? ""),
    technicianId: String(formData.get("technicianId") ?? ""),
    promoteToScheduled: formData.get("promoteToScheduled") !== "false",
  });

  if (!parsed.success) return;

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, parsed.data.orderId))
      .limit(1);

    if (!existing || existing.status === "cancelado") return;

    let validTechId: string | null = null;
    if (parsed.data.technicianId) {
      const [tech] = await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.id, parsed.data.technicianId),
            eq(users.role, "tecnico"),
            eq(users.isActive, true)
          )
        )
        .limit(1);
      validTechId = tech?.id ?? null;
    }

    const shouldPromote =
      parsed.data.promoteToScheduled &&
      Boolean(parsed.data.scheduledDate) &&
      (existing.status === "pendiente" || existing.status === "cotizado");
    const nextStatus = shouldPromote ? "agendado" : existing.status;

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({
          scheduledDate: parsed.data.scheduledDate,
          scheduledSlot: parsed.data.scheduledSlot as ScheduledSlot | null,
          technicianId: validTechId,
          status: nextStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, existing.id));

      if (shouldPromote) {
        await tx.insert(orderStatusHistory).values({
          orderId: existing.id,
          fromStatus: existing.status,
          toStatus: "agendado",
          changedBy: admin.id,
          note: `Cita asignada en agenda para ${parsed.data.scheduledDate}${
            parsed.data.scheduledSlot ? ` (${parsed.data.scheduledSlot})` : ""
          }.`,
        });
      }
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "order.scheduled",
      entity: "orders",
      entityId: String(existing.id),
      diff: {
        fromStatus: existing.status,
        toStatus: nextStatus,
        scheduledDate: parsed.data.scheduledDate,
        scheduledSlot: parsed.data.scheduledSlot,
        technicianId: validTechId,
      },
    });

    revalidatePath("/admin/agenda");
    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");
    revalidatePath(`/admin/ordenes/${existing.id}`);
    revalidatePath(`/ordenes/${existing.id}`);
    revalidatePath("/perfil");
    revalidatePath("/tecnico");
    revalidatePath("/cotizador");
  } catch (err) {
    logger.error("assign_order_schedule_failed", err, {
      adminId: admin.id,
      orderId: parsed.data.orderId,
    });
  }
}
