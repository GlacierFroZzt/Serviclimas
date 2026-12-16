import { and, asc, desc, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { ACTIVE_ORDER_STATUSES } from "@/core/config/constants";
import { getDb } from "@/core/db";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";
import { serviceTypes } from "@/modules/pricing/schema";
import { getBusinessSettings } from "@/modules/settings/service";
import { sortOrdersForRoute } from "./route-sort";
import { orderEvidence, type OrderEvidenceRecord } from "./schema";

export async function listActiveTechnicians() {
  const db = getDb();
  return db
    .select({
      id: users.id,
      name: users.name,
      phone: users.phone,
      email: users.email,
    })
    .from(users)
    .where(and(eq(users.role, "tecnico"), eq(users.isActive, true)))
    .orderBy(asc(users.name));
}

export async function listTechniciansForAdmin() {
  const db = getDb();
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      isActive: users.isActive,
      createdAt: users.createdAt,
      activeOrders: sql<number>`count(${orders.id}) filter (where ${orders.status} in ('agendado', 'en_camino', 'en_proceso'))::int`,
      completedOrders: sql<number>`count(${orders.id}) filter (where ${orders.status} = 'completado')::int`,
    })
    .from(users)
    .leftJoin(orders, eq(orders.technicianId, users.id))
    .where(eq(users.role, "tecnico"))
    .groupBy(users.id)
    .orderBy(desc(users.isActive), asc(users.name));
}

export async function listTechnicianOrders(params: {
  technicianId: string;
  isAdminView: boolean;
  dateIso: string;
}) {
  const db = getDb();
  const business = await getBusinessSettings();
  const baseOwnerFilter = params.isAdminView
    ? undefined
    : eq(orders.technicianId, params.technicianId);

  const dayConditions = [
    eq(orders.scheduledDate, params.dateIso),
    ne(orders.status, "cancelado"),
  ];
  if (baseOwnerFilter) dayConditions.push(baseOwnerFilter);

  const upcomingConditions = [
    gt(orders.scheduledDate, params.dateIso),
    inArray(orders.status, [...ACTIVE_ORDER_STATUSES]),
  ];
  if (baseOwnerFilter) upcomingConditions.push(baseOwnerFilter);

  const selectFields = {
    id: orders.id,
    folio: orders.folio,
    status: orders.status,
    scheduledDate: orders.scheduledDate,
    scheduledSlot: orders.scheduledSlot,
    address: orders.address,
    lat: orders.lat,
    lng: orders.lng,
    totalMxn: orders.totalMxn,
    depositPaidMxn: orders.depositPaidMxn,
    unitQuantity: orders.unitQuantity,
    technicianId: orders.technicianId,
    customerName: users.name,
    customerPhone: users.phone,
    serviceName: serviceTypes.name,
  };

  const [dayRows, upcomingRows] = await Promise.all([
    db
      .select(selectFields)
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .where(and(...dayConditions)),
    db
      .select(selectFields)
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .where(and(...upcomingConditions))
      .orderBy(asc(orders.scheduledDate), asc(orders.createdAt))
      .limit(20),
  ]);

  const sortedDay = sortOrdersForRoute(dayRows, {
    lat: business.baseLat,
    lng: business.baseLng,
  });

  return { dayOrders: sortedDay, upcomingOrders: upcomingRows };
}

export async function listEvidenceForOrder(
  orderId: number
): Promise<OrderEvidenceRecord[]> {
  const db = getDb();
  return db
    .select()
    .from(orderEvidence)
    .where(eq(orderEvidence.orderId, orderId))
    .orderBy(asc(orderEvidence.createdAt));
}

export async function getEvidenceWithOrder(evidenceId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(evidenceId)) return null;
  const db = getDb();
  const [row] = await db
    .select({
      evidence: orderEvidence,
      orderFolio: orders.folio,
      orderCustomerId: orders.customerId,
      orderTechnicianId: orders.technicianId,
    })
    .from(orderEvidence)
    .innerJoin(orders, eq(orderEvidence.orderId, orders.id))
    .where(eq(orderEvidence.id, evidenceId))
    .limit(1);
  return row ?? null;
}
