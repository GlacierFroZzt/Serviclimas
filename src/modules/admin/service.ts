import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import {
  ACTIVE_ORDER_STATUSES,
  BRAND_TIMEZONE,
  type OrderStatus,
} from "@/core/config/constants";
import { getDb } from "@/core/db";
import { todayInMazatlanIso } from "@/core/utils/format";
import { users } from "@/modules/auth/schema";
import { orders } from "@/modules/orders/schema";
import { countPendingPayments } from "@/modules/payments/service";
import { serviceTypes } from "@/modules/pricing/schema";
import { countPendingReviews } from "@/modules/reviews/service";

export async function getAdminDashboardData() {
  const db = getDb();
  const todayIso = todayInMazatlanIso();

  const [metricsRow, activeOrders, pendingReviews, pendingPayments] =
    await Promise.all([
    db
      .select({
        todayCount: sql<number>`count(*) filter (where (${orders.createdAt} AT TIME ZONE ${BRAND_TIMEZONE})::date = ${todayIso}::date)::int`,
        pendingCount: sql<number>`count(*) filter (where ${orders.status} = 'pendiente')::int`,
        activeFieldCount: sql<number>`count(*) filter (where ${orders.status} in ('agendado', 'en_camino', 'en_proceso'))::int`,
        completedCount: sql<number>`count(*) filter (where ${orders.status} = 'completado')::int`,
      })
      .from(orders),
    db
      .select({
        id: orders.id,
        folio: orders.folio,
        status: orders.status,
        address: orders.address,
        scheduledDate: orders.scheduledDate,
        totalMxn: orders.totalMxn,
        createdAt: orders.createdAt,
        customerName: users.name,
        customerPhone: users.phone,
        serviceName: serviceTypes.name,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .where(inArray(orders.status, [...ACTIVE_ORDER_STATUSES]))
      .orderBy(desc(orders.createdAt))
      .limit(15),
    countPendingReviews(),
    countPendingPayments(),
  ]);

  return {
    metrics: {
      todayCount: metricsRow[0]?.todayCount ?? 0,
      pendingCount: metricsRow[0]?.pendingCount ?? 0,
      activeFieldCount: metricsRow[0]?.activeFieldCount ?? 0,
      completedCount: metricsRow[0]?.completedCount ?? 0,
      pendingReviews,
      pendingPayments,
    },
    activeOrders,
  };
}

export async function listOrdersForAdmin(params: {
  status?: OrderStatus | "all" | "activas";
  query?: string;
  page?: number;
  pageSize?: number;
}) {
  const db = getDb();
  const pageSize = params.pageSize ?? 20;
  const conditions = [];

  if (params.status === "activas") {
    conditions.push(inArray(orders.status, [...ACTIVE_ORDER_STATUSES]));
  } else if (params.status && params.status !== "all") {
    conditions.push(eq(orders.status, params.status));
  }

  const trimmedQuery = params.query?.trim();
  if (trimmedQuery) {
    const pattern = `%${trimmedQuery}%`;
    conditions.push(
      or(
        ilike(orders.folio, pattern),
        ilike(users.name, pattern),
        ilike(users.phone, pattern),
        ilike(orders.address, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRow, items] = await Promise.all([
    db
      .select({ total: count() })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .where(whereClause),
    db
      .select({
        id: orders.id,
        folio: orders.folio,
        status: orders.status,
        address: orders.address,
        scheduledDate: orders.scheduledDate,
        totalMxn: orders.totalMxn,
        createdAt: orders.createdAt,
        customerName: users.name,
        customerPhone: users.phone,
        serviceName: serviceTypes.name,
      })
      .from(orders)
      .innerJoin(users, eq(orders.customerId, users.id))
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .where(whereClause)
      .orderBy(desc(orders.createdAt))
      .limit(pageSize)
      .offset((Math.max(1, params.page ?? 1) - 1) * pageSize),
  ]);

  const total = Number(countRow[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);

  return { items, total, page, totalPages };
}
