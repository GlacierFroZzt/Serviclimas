import { and, asc, count, eq, gte, inArray, isNotNull, isNull, lte, ne, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  ACTIVE_ORDER_STATUSES,
  type OrderStatus,
  type ScheduledSlot,
} from "@/core/config/constants";
import { getDb } from "@/core/db";
import { addDaysIso, todayInLocalIso } from "@/core/utils/format";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";
import { serviceTypes } from "@/modules/pricing/schema";
import {
  computeSlotAvailability,
  computeSlotCapacity,
  getUpcomingDatesIso,
  isSundayIso,
  type DayAvailability,
} from "./availability";

export async function getActiveTechnicianCount(): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: count() })
    .from(users)
    .where(and(eq(users.role, "tecnico"), eq(users.isActive, true)));
  return Number(row?.total ?? 0);
}

export async function getPublicAvailability(numDays = 14): Promise<{
  todayIso: string;
  capacityPerSlot: number;
  activeTechnicians: number;
  days: DayAvailability[];
}> {
  const db = getDb();
  const todayIso = todayInLocalIso();
  // Empezar desde mañana para dar margen de confirmación operativa
  const startDate = addDaysIso(todayIso, 1);
  const dates = getUpcomingDatesIso(startDate, numDays);
  const endDate = dates[dates.length - 1] ?? startDate;

  const [activeTechnicians, rows] = await Promise.all([
    getActiveTechnicianCount(),
    db
      .select({
        scheduledDate: orders.scheduledDate,
        scheduledSlot: orders.scheduledSlot,
      })
      .from(orders)
      .where(
        and(
          ne(orders.status, "cancelado"),
          isNotNull(orders.scheduledDate),
          isNotNull(orders.scheduledSlot),
          gte(orders.scheduledDate, startDate),
          lte(orders.scheduledDate, endDate)
        )
      ),
  ]);

  const bookings = rows
    .filter(
      (r): r is { scheduledDate: string; scheduledSlot: ScheduledSlot } =>
        Boolean(r.scheduledDate && r.scheduledSlot)
    )
    .map((r) => ({ date: r.scheduledDate, slot: r.scheduledSlot }));

  const capacityPerSlot = computeSlotCapacity(activeTechnicians);
  const days = computeSlotAvailability({ dates, bookings, capacityPerSlot });

  return { todayIso, capacityPerSlot, activeTechnicians, days };
}

export async function isSlotAvailableForBooking(
  scheduledDate: string,
  scheduledSlot: ScheduledSlot
): Promise<{ available: boolean; reason?: string }> {
  const todayIso = todayInLocalIso();
  if (scheduledDate <= todayIso) {
    return {
      available: false,
      reason: "Selecciona una fecha a partir de mañana.",
    };
  }
  if (isSundayIso(scheduledDate)) {
    return {
      available: false,
      reason: "Los domingos no contamos con servicio programado.",
    };
  }

  const db = getDb();
  const [activeTechnicians, [bookedRow]] = await Promise.all([
    getActiveTechnicianCount(),
    db
      .select({ total: count() })
      .from(orders)
      .where(
        and(
          ne(orders.status, "cancelado"),
          eq(orders.scheduledDate, scheduledDate),
          eq(orders.scheduledSlot, scheduledSlot)
        )
      ),
  ]);

  const capacity = computeSlotCapacity(activeTechnicians);
  const booked = Number(bookedRow?.total ?? 0);
  if (booked >= capacity) {
    return {
      available: false,
      reason:
        "Ese bloque horario acaba de llenarse. Elige otro horario o déjalo sin definir para coordinar por WhatsApp.",
    };
  }

  return { available: true };
}

export interface AgendaOrderDto {
  id: number;
  folio: string;
  status: OrderStatus;
  scheduledDate: string | null;
  scheduledSlot: ScheduledSlot | null;
  technicianId: string | null;
  technicianName: string | null;
  customerName: string;
  customerPhone: string;
  address: string;
  serviceName: string;
  unitQuantity: number;
}

export async function getAgendaData(params: {
  startDate: string;
  endDate: string;
}) {
  const db = getDb();
  const techUsers = alias(users, "tech_users");

  const [scheduledRows, pendingDispatchRows, technicians] = await Promise.all([
    db
      .select({
        id: orders.id,
        folio: orders.folio,
        status: orders.status,
        scheduledDate: orders.scheduledDate,
        scheduledSlot: orders.scheduledSlot,
        technicianId: orders.technicianId,
        technicianName: techUsers.name,
        customerName: users.name,
        customerPhone: users.phone,
        address: orders.address,
        serviceName: serviceTypes.name,
        unitQuantity: orders.unitQuantity,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .leftJoin(techUsers, eq(orders.technicianId, techUsers.id))
      .where(
        and(
          ne(orders.status, "cancelado"),
          isNotNull(orders.scheduledDate),
          gte(orders.scheduledDate, params.startDate),
          lte(orders.scheduledDate, params.endDate)
        )
      )
      .orderBy(asc(orders.scheduledDate), asc(orders.createdAt)),
    db
      .select({
        id: orders.id,
        folio: orders.folio,
        status: orders.status,
        scheduledDate: orders.scheduledDate,
        scheduledSlot: orders.scheduledSlot,
        technicianId: orders.technicianId,
        technicianName: techUsers.name,
        customerName: users.name,
        customerPhone: users.phone,
        address: orders.address,
        serviceName: serviceTypes.name,
        unitQuantity: orders.unitQuantity,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .leftJoin(techUsers, eq(orders.technicianId, techUsers.id))
      .where(
        and(
          inArray(orders.status, [...ACTIVE_ORDER_STATUSES]),
          or(
            isNull(orders.scheduledDate),
            isNull(orders.technicianId),
            isNull(orders.scheduledSlot)
          )
        )
      )
      .orderBy(asc(orders.scheduledDate), asc(orders.createdAt))
      .limit(40),
    db
      .select({
        id: users.id,
        name: users.name,
        phone: users.phone,
        isActive: users.isActive,
      })
      .from(users)
      .where(and(eq(users.role, "tecnico"), eq(users.isActive, true)))
      .orderBy(asc(users.name)),
  ]);

  return {
    scheduledOrders: scheduledRows satisfies AgendaOrderDto[],
    pendingDispatch: pendingDispatchRows satisfies AgendaOrderDto[],
    technicians,
    capacityPerSlot: computeSlotCapacity(technicians.length),
  };
}
