"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { REMINDER_STATUSES } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { requireAdmin, requireUser } from "@/core/security/guards";
import { customerUnits, reminders } from "./schema";
import { generateDueReminders } from "./service";

const updateUnitSchema = z.object({
  unitId: z.string().uuid(),
  customLabel: z.string().trim().min(2).max(100),
  locationLabel: z.string().trim().max(80).optional().default(""),
  serialNumber: z.string().trim().max(80).optional().default(""),
});

export async function updateCustomerUnitAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = updateUnitSchema.safeParse({
    unitId: String(formData.get("unitId") ?? ""),
    customLabel: String(formData.get("customLabel") ?? ""),
    locationLabel: String(formData.get("locationLabel") ?? ""),
    serialNumber: String(formData.get("serialNumber") ?? ""),
  });
  if (!parsed.success) return;

  try {
    const db = getDb();
    const whereClause =
      user.role === "admin"
        ? eq(customerUnits.id, parsed.data.unitId)
        : and(
            eq(customerUnits.id, parsed.data.unitId),
            eq(customerUnits.customerId, user.id)
          );

    await db
      .update(customerUnits)
      .set({
        customLabel: parsed.data.customLabel,
        locationLabel: parsed.data.locationLabel || null,
        serialNumber: parsed.data.serialNumber || null,
        updatedAt: new Date(),
      })
      .where(whereClause);

    revalidatePath("/mis-equipos");
  } catch (err) {
    logger.error("customer_unit_update_failed", err, {
      userId: user.id,
      unitId: parsed.data.unitId,
    });
  }
}

const reminderStatusSchema = z.object({
  reminderId: z.string().uuid(),
  status: z.enum(REMINDER_STATUSES),
});

export async function updateReminderStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = reminderStatusSchema.safeParse({
    reminderId: String(formData.get("reminderId") ?? ""),
    status: String(formData.get("status") ?? ""),
  });
  if (!parsed.success) return;

  try {
    const db = getDb();
    await db
      .update(reminders)
      .set({
        status: parsed.data.status,
        sentAt: parsed.data.status === "sent" ? new Date() : null,
        sentBy: parsed.data.status === "sent" ? admin.id : null,
      })
      .where(eq(reminders.id, parsed.data.reminderId));

    revalidatePath("/admin/recordatorios");
    revalidatePath("/admin");
  } catch (err) {
    logger.error("reminder_status_update_failed", err, {
      adminId: admin.id,
      reminderId: parsed.data.reminderId,
    });
  }
}

export async function runRemindersNowAction(): Promise<void> {
  const admin = await requireAdmin();
  try {
    const result = await generateDueReminders();
    logger.info("reminders_manual_run", {
      adminId: admin.id,
      createdCount: result.createdCount,
      breakdown: result.breakdown,
    });
    revalidatePath("/admin/recordatorios");
    revalidatePath("/admin");
  } catch (err) {
    logger.error("reminders_manual_run_failed", err, { adminId: admin.id });
  }
}
