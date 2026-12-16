import { and, asc, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/core/db";
import { users } from "@/modules/auth/schema";
import { serviceTypes } from "@/modules/pricing/schema";
import {
  orderItems,
  orders,
  orderStatusHistory,
  type OrderItemRecord,
  type OrderRecord,
  type OrderStatusHistoryRecord,
} from "./schema";

export interface OrderSummaryDto {
  id: number;
  folio: string;
  status: OrderRecord["status"];
  address: string;
  scheduledDate: string | null;
  scheduledSlot: OrderRecord["scheduledSlot"];
  totalMxn: string;
  serviceName: string;
  createdAt: Date;
}

export interface OrderDetailDto {
  order: OrderRecord;
  serviceName: string;
  technicianName: string | null;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    companyName: string | null;
    rfc: string | null;
    fiscalRegime: string | null;
    fiscalZipCode: string | null;
    cfdiUse: string | null;
    billingEmail: string | null;
  };
  items: OrderItemRecord[];
  history: OrderStatusHistoryRecord[];
}

export async function listOrdersForCustomer(
  customerId: string
): Promise<OrderSummaryDto[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: orders.id,
      folio: orders.folio,
      status: orders.status,
      address: orders.address,
      scheduledDate: orders.scheduledDate,
      scheduledSlot: orders.scheduledSlot,
      totalMxn: orders.totalMxn,
      serviceName: serviceTypes.name,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt));

  return rows;
}

export async function getOrderDetail(params: {
  orderId: number;
  customerId?: string;
}): Promise<OrderDetailDto | null> {
  const db = getDb();
  const whereClause = params.customerId
    ? and(eq(orders.id, params.orderId), eq(orders.customerId, params.customerId))
    : eq(orders.id, params.orderId);

  const techUsers = alias(users, "detail_tech_users");
  const [row] = await db
    .select({
      order: orders,
      serviceName: serviceTypes.name,
      technicianName: techUsers.name,
      customer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        companyName: users.companyName,
        rfc: users.rfc,
        fiscalRegime: users.fiscalRegime,
        fiscalZipCode: users.fiscalZipCode,
        cfdiUse: users.cfdiUse,
        billingEmail: users.billingEmail,
      },
    })
    .from(orders)
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .innerJoin(users, eq(orders.customerId, users.id))
    .leftJoin(techUsers, eq(orders.technicianId, techUsers.id))
    .where(whereClause)
    .limit(1);

  if (!row) return null;

  const [items, history] = await Promise.all([
    db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, row.order.id))
      .orderBy(asc(orderItems.createdAt)),
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, row.order.id))
      .orderBy(desc(orderStatusHistory.createdAt)),
  ]);

  return {
    order: row.order,
    serviceName: row.serviceName,
    technicianName: row.technicianName,
    customer: row.customer,
    items,
    history,
  };
}

export async function getPublicOrderTracking(token: string) {
  const clean = token.trim();
  if (clean.length < 16 || clean.length > 100) return null;

  const db = getDb();
  const [row] = await db
    .select({
      id: orders.id,
      folio: orders.folio,
      status: orders.status,
      unitQuantity: orders.unitQuantity,
      totalMxn: orders.totalMxn,
      scheduledDate: orders.scheduledDate,
      scheduledSlot: orders.scheduledSlot,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
      serviceName: serviceTypes.name,
      customerName: users.name,
    })
    .from(orders)
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .innerJoin(users, eq(orders.customerId, users.id))
    .where(eq(orders.trackingToken, clean))
    .limit(1);

  if (!row) return null;

  const history = await db
    .select({
      id: orderStatusHistory.id,
      toStatus: orderStatusHistory.toStatus,
      note: orderStatusHistory.note,
      createdAt: orderStatusHistory.createdAt,
    })
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.orderId, row.id))
    .orderBy(desc(orderStatusHistory.createdAt));

  // Exponer únicamente el primer nombre para proteger privacidad en enlaces compartidos.
  const firstName = row.customerName.trim().split(/\s+/)[0] ?? "Cliente";

  return {
    folio: row.folio,
    status: row.status,
    unitQuantity: row.unitQuantity,
    totalMxn: row.totalMxn,
    scheduledDate: row.scheduledDate,
    scheduledSlot: row.scheduledSlot,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    serviceName: row.serviceName,
    customerFirstName: firstName,
    history,
  };
}
