import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  ne,
  or,
  sql,
} from "drizzle-orm";
import {
  ACTIVE_ORDER_STATUSES,
  BRAND_TIMEZONE,
  type OrderStatus,
} from "@/core/config/constants";
import { getDb } from "@/core/db";
import { todayInLocalIso, toMoneyNumber } from "@/core/utils/format";
import { users } from "@/modules/auth/schema";
import { customerUnits } from "@/modules/maintenance/schema";
import { countPendingReminders } from "@/modules/maintenance/service";
import { orders } from "@/modules/orders/schema";
import { countPendingPayments } from "@/modules/payments/service";
import { serviceTypes } from "@/modules/pricing/schema";
import { countPendingReviews } from "@/modules/reviews/service";
import { auditLogs } from "./schema";

export async function getAdminNavCounts() {
  const [pendingReviews, pendingPayments, pendingReminders] = await Promise.all([
    countPendingReviews(),
    countPendingPayments(),
    countPendingReminders(),
  ]);
  return { pendingReviews, pendingPayments, pendingReminders };
}

export async function getAdminDashboardData() {
  const db = getDb();
  const todayIso = todayInLocalIso();

  const [metricsRow, activeOrders, navCounts] = await Promise.all([
    db
      .select({
        todayCount: sql<number>`count(*) filter (where (${orders.createdAt} AT TIME ZONE ${BRAND_TIMEZONE})::date = ${todayIso}::date)::int`,
        pendingCount: sql<number>`count(*) filter (where ${orders.status} = 'pendiente')::int`,
        activeFieldCount: sql<number>`count(*) filter (where ${orders.status} in ('agendado', 'en_camino', 'en_proceso'))::int`,
        completedCount: sql<number>`count(*) filter (where ${orders.status} = 'completado')::int`,
        totalOrders: sql<number>`count(*)::int`,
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
    getAdminNavCounts(),
  ]);

  return {
    metrics: {
      todayCount: metricsRow[0]?.todayCount ?? 0,
      pendingCount: metricsRow[0]?.pendingCount ?? 0,
      activeFieldCount: metricsRow[0]?.activeFieldCount ?? 0,
      completedCount: metricsRow[0]?.completedCount ?? 0,
      totalOrders: metricsRow[0]?.totalOrders ?? 0,
      ...navCounts,
    },
    activeOrders,
  };
}

const MONTH_LABELS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export async function getAdminAnalytics() {
  const db = getDb();
  const todayIso = todayInLocalIso();
  const [curYear, curMonth] = todayIso
    .split("-")
    .map((n) => Number.parseInt(n, 10));

  const months: Array<{ key: string; label: string }> = [];
  for (let i = 5; i >= 0; i -= 1) {
    const dt = new Date(Date.UTC(curYear, curMonth - 1 - i, 1, 12, 0, 0));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth();
    months.push({
      key: `${y}-${String(m + 1).padStart(2, "0")}`,
      label: `${MONTH_LABELS[m]} ${String(y).slice(2)}`,
    });
  }

  const sixMonthsAgo = new Date(Date.UTC(curYear, curMonth - 6, 1, 0, 0, 0));

  const [monthlyRows, serviceRows, kpiRow] = await Promise.all([
    db
      .select({
        monthKey: sql<string>`to_char(${orders.createdAt} AT TIME ZONE ${BRAND_TIMEZONE}, 'YYYY-MM')`,
        bookedRevenue: sql<string>`coalesce(sum(${orders.totalMxn}) filter (where ${orders.status} <> 'cancelado'), 0)`,
        completedRevenue: sql<string>`coalesce(sum(${orders.totalMxn}) filter (where ${orders.status} = 'completado'), 0)`,
        collectedRevenue: sql<string>`coalesce(sum(${orders.depositPaidMxn}) filter (where ${orders.status} <> 'cancelado'), 0)`,
        orderCount: sql<number>`count(*) filter (where ${orders.status} <> 'cancelado')::int`,
      })
      .from(orders)
      .where(gte(orders.createdAt, sixMonthsAgo))
      .groupBy(sql`1`),
    db
      .select({
        serviceName: serviceTypes.name,
        orderCount: sql<number>`count(${orders.id})::int`,
        revenue: sql<string>`coalesce(sum(${orders.totalMxn}), 0)`,
      })
      .from(orders)
      .innerJoin(serviceTypes, eq(orders.serviceTypeId, serviceTypes.id))
      .where(ne(orders.status, "cancelado"))
      .groupBy(serviceTypes.id, serviceTypes.name)
      .orderBy(desc(sql`count(${orders.id})`)),
    db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        completedOrders: sql<number>`count(*) filter (where ${orders.status} = 'completado')::int`,
        completedRevenue: sql<string>`coalesce(sum(${orders.totalMxn}) filter (where ${orders.status} = 'completado'), 0)`,
        collectedTotal: sql<string>`coalesce(sum(${orders.depositPaidMxn}) filter (where ${orders.status} <> 'cancelado'), 0)`,
      })
      .from(orders),
  ]);

  const byMonth = new Map(monthlyRows.map((r) => [r.monthKey, r]));
  const monthlySeries = months.map((m) => {
    const row = byMonth.get(m.key);
    return {
      key: m.key,
      label: m.label,
      bookedRevenue: toMoneyNumber(row?.bookedRevenue ?? 0),
      completedRevenue: toMoneyNumber(row?.completedRevenue ?? 0),
      collectedRevenue: toMoneyNumber(row?.collectedRevenue ?? 0),
      orderCount: Number(row?.orderCount ?? 0),
    };
  });

  const currentMonthEntry = monthlySeries[monthlySeries.length - 1];
  const totalOrders = Number(kpiRow[0]?.totalOrders ?? 0);
  const completedOrders = Number(kpiRow[0]?.completedOrders ?? 0);
  const completedRevenue = toMoneyNumber(kpiRow[0]?.completedRevenue ?? 0);
  const collectedTotal = toMoneyNumber(kpiRow[0]?.collectedTotal ?? 0);
  const avgTicketMxn =
    completedOrders > 0 ? toMoneyNumber(completedRevenue / completedOrders) : 0;
  const conversionRatePct =
    totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 1000) / 10 : 0;

  return {
    monthlySeries,
    serviceBreakdown: serviceRows.map((s) => ({
      serviceName: s.serviceName,
      orderCount: Number(s.orderCount),
      revenue: toMoneyNumber(s.revenue),
    })),
    currentMonthCollectedMxn: currentMonthEntry?.collectedRevenue ?? 0,
    currentMonthBookedMxn: currentMonthEntry?.bookedRevenue ?? 0,
    collectedTotalMxn: collectedTotal,
    completedRevenueMxn: completedRevenue,
    avgTicketMxn,
    conversionRatePct,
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

export async function listCustomersForAdmin(query?: string) {
  const db = getDb();
  const conditions = [inArray(users.role, ["particular", "empresa"])];
  const trimmed = query?.trim();
  if (trimmed) {
    const pattern = `%${trimmed}%`;
    conditions.push(
      or(
        ilike(users.name, pattern),
        ilike(users.email, pattern),
        ilike(users.phone, pattern),
        ilike(users.companyName, pattern),
        ilike(users.rfc, pattern)
      )!
    );
  }

  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      companyName: users.companyName,
      rfc: users.rfc,
      fiscalRegime: users.fiscalRegime,
      createdAt: users.createdAt,
      ordersCount: sql<number>`count(distinct ${orders.id})::int`,
      totalSpentMxn: sql<string>`coalesce(sum(case when ${orders.status} <> 'cancelado' then ${orders.totalMxn} else 0 end), 0)`,
      unitsCount: sql<number>`(select count(*)::int from ${customerUnits} where ${customerUnits.customerId} = ${users.id})`,
    })
    .from(users)
    .leftJoin(orders, eq(orders.customerId, users.id))
    .where(and(...conditions))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt))
    .limit(100);
}

export async function listAuditLogsForAdmin(params?: {
  entity?: string;
  limit?: number;
}) {
  const db = getDb();
  const whereClause =
    params?.entity && params.entity !== "all"
      ? eq(auditLogs.entity, params.entity)
      : undefined;

  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entity: auditLogs.entity,
      entityId: auditLogs.entityId,
      diff: auditLogs.diff,
      createdAt: auditLogs.createdAt,
      actorName: users.name,
      actorEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt))
    .limit(params?.limit ?? 100);
}
