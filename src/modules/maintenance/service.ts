import { and, count, desc, eq, gte, inArray, lte, notExists, sql } from "drizzle-orm";
import type {
  ReminderKind,
  ReminderStatus,
  ScheduledSlot,
} from "@/core/config/constants";
import { SCHEDULED_SLOT_LABELS } from "@/core/config/constants";
import { getDb, type AppDb } from "@/core/db";
import {
  addDaysIso,
  addMonthsIso,
  formatDateOnly,
  todayInLocalIso,
} from "@/core/utils/format";
import { users } from "@/modules/auth/schema";
import { products } from "@/modules/catalog/schema";
import { orderItems, orders, type SiteSpecs } from "@/modules/orders/schema";
import { serviceTypes } from "@/modules/pricing/schema";
import { reviews } from "@/modules/reviews/schema";
import { getBusinessSettings } from "@/modules/settings/service";
import { customerUnits, reminders, scheduleRuns } from "./schema";

type DbExecutor = Pick<AppDb, "select" | "insert" | "update">;

export async function syncCustomerUnitsOnOrderCompleted(
  tx: DbExecutor,
  params: {
    orderId: number;
    customerId: string;
    serviceTypeId: string;
    unitQuantity: number;
    siteSpecs: SiteSpecs;
  }
): Promise<void> {
  const [service] = await tx
    .select({ slug: serviceTypes.slug, name: serviceTypes.name })
    .from(serviceTypes)
    .where(eq(serviceTypes.id, params.serviceTypeId))
    .limit(1);

  if (!service) return;
  const slug = service.slug.toLowerCase();
  const todayIso = todayInLocalIso();

  if (slug.includes("instalacion") && !slug.includes("desinstalacion")) {
    const [existing] = await tx
      .select({ total: count() })
      .from(customerUnits)
      .where(eq(customerUnits.originOrderId, params.orderId));

    if (Number(existing?.total ?? 0) > 0) {
      return; // Idempotente: ya fue registrado
    }

    const [productItem] = await tx
      .select({ productId: orderItems.productId, name: orderItems.name })
      .from(orderItems)
      .where(
        and(
          eq(orderItems.orderId, params.orderId),
          eq(orderItems.itemType, "product")
        )
      )
      .limit(1);

    const qty = Math.max(1, Math.min(20, params.unitQuantity));
    const baseLabel = productItem?.name ?? "Minisplit instalado";
    const warrantyUntil = addMonthsIso(todayIso, 12);
    const nextMaintenanceAt = addMonthsIso(todayIso, 6);

    const rowsToInsert = Array.from({ length: qty }, (_, idx) => ({
      customerId: params.customerId,
      productId: productItem?.productId ?? null,
      originOrderId: params.orderId,
      customLabel: qty > 1 ? `${baseLabel} #${idx + 1}` : baseLabel,
      installedAt: todayIso,
      warrantyUntil,
      nextMaintenanceAt,
    }));

    await tx.insert(customerUnits).values(rowsToInsert);
    return;
  }

  if (slug.includes("mantenimiento") && params.siteSpecs.customerUnitId) {
    await tx
      .update(customerUnits)
      .set({
        lastMaintenanceAt: todayIso,
        nextMaintenanceAt: addMonthsIso(todayIso, 6),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(customerUnits.id, params.siteSpecs.customerUnitId),
          eq(customerUnits.customerId, params.customerId)
        )
      );
  }
}

export type MaintenanceHealth = "al_dia" | "proximo" | "vencido";

export interface CustomerUnitDto {
  id: string;
  customLabel: string;
  locationLabel: string | null;
  serialNumber: string | null;
  installedAt: string;
  warrantyUntil: string;
  lastMaintenanceAt: string | null;
  nextMaintenanceAt: string;
  originOrderId: number | null;
  productImageUrl: string | null;
  productBrand: string | null;
  productTonnage: string | null;
  health: MaintenanceHealth;
  warrantyActive: boolean;
}

export function classifyUnitHealth(
  nextMaintenanceAt: string,
  todayIso: string
): MaintenanceHealth {
  if (nextMaintenanceAt < todayIso) return "vencido";
  const warningIso = addDaysIso(todayIso, 15);
  if (nextMaintenanceAt <= warningIso) return "proximo";
  return "al_dia";
}

export async function listCustomerUnits(
  customerId: string
): Promise<CustomerUnitDto[]> {
  const db = getDb();
  const todayIso = todayInLocalIso();

  const rows = await db
    .select({
      unit: customerUnits,
      productImageUrl: products.imageUrl,
      productBrand: products.brand,
      productTonnage: products.tonnage,
    })
    .from(customerUnits)
    .leftJoin(products, eq(customerUnits.productId, products.id))
    .where(eq(customerUnits.customerId, customerId))
    .orderBy(customerUnits.nextMaintenanceAt, desc(customerUnits.createdAt));

  return rows.map(({ unit, productImageUrl, productBrand, productTonnage }) => ({
    id: unit.id,
    customLabel: unit.customLabel,
    locationLabel: unit.locationLabel,
    serialNumber: unit.serialNumber,
    installedAt: unit.installedAt,
    warrantyUntil: unit.warrantyUntil,
    lastMaintenanceAt: unit.lastMaintenanceAt,
    nextMaintenanceAt: unit.nextMaintenanceAt,
    originOrderId: unit.originOrderId,
    productImageUrl,
    productBrand,
    productTonnage,
    health: classifyUnitHealth(unit.nextMaintenanceAt, todayIso),
    warrantyActive: unit.warrantyUntil >= todayIso,
  }));
}

export async function countPendingReminders(): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: count() })
    .from(reminders)
    .where(eq(reminders.status, "pending"));
  return Number(row?.total ?? 0);
}

export async function listRemindersForAdmin(status: ReminderStatus | "all" = "pending") {
  const db = getDb();
  const whereClause = status === "all" ? undefined : eq(reminders.status, status);

  return db
    .select({
      id: reminders.id,
      kind: reminders.kind,
      dueDate: reminders.dueDate,
      status: reminders.status,
      messagePreview: reminders.messagePreview,
      orderId: reminders.orderId,
      customerUnitId: reminders.customerUnitId,
      sentAt: reminders.sentAt,
      createdAt: reminders.createdAt,
      customerName: users.name,
      customerPhone: users.phone,
      customerEmail: users.email,
      orderFolio: orders.folio,
      unitLabel: customerUnits.customLabel,
    })
    .from(reminders)
    .innerJoin(users, eq(reminders.customerId, users.id))
    .leftJoin(orders, eq(reminders.orderId, orders.id))
    .leftJoin(customerUnits, eq(reminders.customerUnitId, customerUnits.id))
    .where(whereClause)
    .orderBy(desc(reminders.dueDate), desc(reminders.createdAt))
    .limit(100);
}

export async function getRecentScheduleRuns(limit = 5) {
  const db = getDb();
  return db
    .select()
    .from(scheduleRuns)
    .orderBy(desc(scheduleRuns.ranAt))
    .limit(limit);
}

export async function generateDueReminders(params?: {
  executionId?: string;
  scheduleName?: string;
  scheduledAt?: Date;
  siteOrigin?: string;
}): Promise<{
  skipped: boolean;
  createdCount: number;
  breakdown: Record<ReminderKind, number>;
}> {
  const db = getDb();
  const executionId = params?.executionId;

  if (executionId) {
    const [insertedRun] = await db
      .insert(scheduleRuns)
      .values({
        executionId,
        scheduleName: params.scheduleName ?? "daily-reminders",
        scheduledAt: params.scheduledAt ?? new Date(),
        createdCount: 0,
      })
      .onConflictDoNothing({ target: scheduleRuns.executionId })
      .returning({ executionId: scheduleRuns.executionId });

    if (!insertedRun) {
      return {
        skipped: true,
        createdCount: 0,
        breakdown: { appointment_24h: 0, maintenance_15d: 0, review_24h: 0 },
      };
    }
  }

  const business = await getBusinessSettings();
  const siteOrigin = (
    params?.siteOrigin ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://serviclimas.vercel.app"
  ).replace(/\/+$/, "");

  const todayIso = todayInLocalIso();
  const tomorrowIso = addDaysIso(todayIso, 1);
  const maintWindowIso = addDaysIso(todayIso, 15);
  const now = new Date();
  const reviewCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const reviewFloor = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const breakdown: Record<ReminderKind, number> = {
    appointment_24h: 0,
    maintenance_15d: 0,
    review_24h: 0,
  };

  // 1. Citas programadas para mañana (24h antes)
  const upcomingOrders = await db
    .select({
      id: orders.id,
      folio: orders.folio,
      customerId: orders.customerId,
      scheduledDate: orders.scheduledDate,
      scheduledSlot: orders.scheduledSlot,
      address: orders.address,
      customerName: users.name,
      serviceName: serviceTypes.name,
    })
    .from(orders)
    .innerJoin(users, eq(orders.customerId, users.id))
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .where(
      and(
        eq(orders.scheduledDate, tomorrowIso),
        inArray(orders.status, ["cotizado", "agendado"])
      )
    );

  for (const o of upcomingOrders) {
    if (!o.scheduledDate) continue;
    const slotText = o.scheduledSlot
      ? SCHEDULED_SLOT_LABELS[o.scheduledSlot as ScheduledSlot]
      : "horario por confirmar";
    const message = [
      `Hola ${o.customerName}, te recordamos tu cita de *${business.businessName}* para mañana ${formatDateOnly(o.scheduledDate)} (${slotText}).`,
      `*Folio:* ${o.folio}`,
      `*Servicio:* ${o.serviceName}`,
      `*Dirección:* ${o.address}`,
      "¿Nos confirmas que podremos pasar?",
    ].join("\n");

    const [created] = await db
      .insert(reminders)
      .values({
        kind: "appointment_24h",
        dedupeKey: `appt:${o.id}:${o.scheduledDate}`,
        customerId: o.customerId,
        orderId: o.id,
        dueDate: todayIso,
        status: "pending",
        messagePreview: message,
        executionId: executionId ?? null,
      })
      .onConflictDoNothing({ target: reminders.dedupeKey })
      .returning({ id: reminders.id });

    if (created) breakdown.appointment_24h += 1;
  }

  // 2. Mantenimientos próximos (<= 15 días o vencidos)
  const dueUnits = await db
    .select({
      id: customerUnits.id,
      customerId: customerUnits.customerId,
      customLabel: customerUnits.customLabel,
      locationLabel: customerUnits.locationLabel,
      nextMaintenanceAt: customerUnits.nextMaintenanceAt,
      customerName: users.name,
    })
    .from(customerUnits)
    .innerJoin(users, eq(customerUnits.customerId, users.id))
    .where(lte(customerUnits.nextMaintenanceAt, maintWindowIso));

  for (const u of dueUnits) {
    const unitDesc = u.locationLabel
      ? `${u.customLabel} (${u.locationLabel})`
      : u.customLabel;
    const rebookUrl = `${siteOrigin}/cotizador?servicio=mantenimiento-preventivo&unidad=${u.id}`;
    const message = [
      `Hola ${u.customerName}, te escribimos de *${business.businessName}*.`,
      `Tu equipo *${unitDesc}* tiene próximo su mantenimiento preventivo (${formatDateOnly(u.nextMaintenanceAt)}).`,
      "Darle servicio cada 6 meses ayuda a evitar fugas de agua, malos olores y consumo extra de luz.",
      `Agenda aquí en un clic: ${rebookUrl}`,
    ].join("\n");

    const [created] = await db
      .insert(reminders)
      .values({
        kind: "maintenance_15d",
        dedupeKey: `maint:${u.id}:${u.nextMaintenanceAt}`,
        customerId: u.customerId,
        customerUnitId: u.id,
        dueDate: u.nextMaintenanceAt,
        status: "pending",
        messagePreview: message,
        executionId: executionId ?? null,
      })
      .onConflictDoNothing({ target: reminders.dedupeKey })
      .returning({ id: reminders.id });

    if (created) breakdown.maintenance_15d += 1;
  }

  // 3. Solicitud de reseña verificada (24h después de completado, sin reseña previa)
  const completedOrders = await db
    .select({
      id: orders.id,
      folio: orders.folio,
      trackingToken: orders.trackingToken,
      customerId: orders.customerId,
      customerName: users.name,
      serviceName: serviceTypes.name,
    })
    .from(orders)
    .innerJoin(users, eq(orders.customerId, users.id))
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .where(
      and(
        eq(orders.status, "completado"),
        lte(sql`coalesce(${orders.completedAt}, ${orders.updatedAt})`, reviewCutoff),
        gte(sql`coalesce(${orders.completedAt}, ${orders.updatedAt})`, reviewFloor),
        notExists(
          db
            .select({ id: reviews.id })
            .from(reviews)
            .where(eq(reviews.orderId, orders.id))
        )
      )
    );

  for (const o of completedOrders) {
    const reviewUrl = `${siteOrigin}/resenas/orden/${o.trackingToken}`;
    const message = [
      `¡Hola ${o.customerName}! Gracias por confiar en *${business.businessName}* para tu ${o.serviceName} (folio *${o.folio}*).`,
      "¿Nos ayudas con tu calificación verificada? Te toma menos de 1 minuto:",
      reviewUrl,
    ].join("\n");

    const [created] = await db
      .insert(reminders)
      .values({
        kind: "review_24h",
        dedupeKey: `review:${o.id}`,
        customerId: o.customerId,
        orderId: o.id,
        dueDate: todayIso,
        status: "pending",
        messagePreview: message,
        executionId: executionId ?? null,
      })
      .onConflictDoNothing({ target: reminders.dedupeKey })
      .returning({ id: reminders.id });

    if (created) breakdown.review_24h += 1;
  }

  const createdCount =
    breakdown.appointment_24h + breakdown.maintenance_15d + breakdown.review_24h;

  if (executionId) {
    await db
      .update(scheduleRuns)
      .set({ createdCount })
      .where(eq(scheduleRuns.executionId, executionId));
  }

  return { skipped: false, createdCount, breakdown };
}
