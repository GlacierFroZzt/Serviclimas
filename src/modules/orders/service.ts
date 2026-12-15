import { and, asc, desc, eq } from "drizzle-orm";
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
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    companyName: string | null;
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

  const [row] = await db
    .select({
      order: orders,
      serviceName: serviceTypes.name,
      customer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        companyName: users.companyName,
      },
    })
    .from(orders)
    .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
    .innerJoin(users, eq(orders.customerId, users.id))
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
    customer: row.customer,
    items,
    history,
  };
}
