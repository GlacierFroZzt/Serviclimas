import { count, desc, eq } from "drizzle-orm";
import { getDb } from "@/core/db";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";
import {
  payments,
  type PaymentRecord,
  type PaymentRecordStatus,
} from "./schema";

export async function listPaymentsForOrder(
  orderId: number
): Promise<PaymentRecord[]> {
  const db = getDb();
  return db
    .select()
    .from(payments)
    .where(eq(payments.orderId, orderId))
    .orderBy(desc(payments.createdAt));
}

export async function getPaymentWithOwner(paymentId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      payment: payments,
      orderCustomerId: orders.customerId,
      orderFolio: orders.folio,
    })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .where(eq(payments.id, paymentId))
    .limit(1);
  return row ?? null;
}

export async function countPendingPayments(): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: count() })
    .from(payments)
    .where(eq(payments.status, "pending"));
  return Number(row?.total ?? 0);
}

export async function listPaymentsForAdmin(
  status: PaymentRecordStatus | "all" = "pending"
) {
  const db = getDb();
  const whereClause = status === "all" ? undefined : eq(payments.status, status);

  const [items, counts] = await Promise.all([
    db
      .select({
        payment: payments,
        folio: orders.folio,
        orderTotalMxn: orders.totalMxn,
        orderStatus: orders.status,
        customerName: users.name,
        customerPhone: users.phone,
      })
      .from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .innerJoin(users, eq(orders.customerId, users.id))
      .where(whereClause)
      .orderBy(desc(payments.createdAt))
      .limit(100),
    db
      .select({ status: payments.status, total: count() })
      .from(payments)
      .groupBy(payments.status),
  ]);

  const summary = {
    pending: 0,
    succeeded: 0,
    failed: 0,
    refunded: 0,
  };
  for (const row of counts) {
    summary[row.status] = Number(row.total);
  }

  return { items, summary };
}
