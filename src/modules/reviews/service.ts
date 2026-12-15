import { and, avg, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/core/db";
import type { ReviewStatus } from "@/core/config/constants";
import { reviews, type ReviewRecord } from "./schema";

export async function listApprovedReviews(limit = 6): Promise<ReviewRecord[]> {
  const db = getDb();
  return db
    .select()
    .from(reviews)
    .where(eq(reviews.status, "approved"))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

export async function listApprovedReviewsPaginated(params: {
  page: number;
  pageSize?: number;
  rating?: number | null;
}) {
  const db = getDb();
  const pageSize = params.pageSize ?? 9;
  const whereClause =
    params.rating && params.rating >= 1 && params.rating <= 5
      ? and(eq(reviews.status, "approved"), eq(reviews.rating, params.rating))
      : eq(reviews.status, "approved");

  const [countRow] = await db
    .select({ total: count() })
    .from(reviews)
    .where(whereClause);

  const [statsRow] = await db
    .select({
      totalAll: count(),
      averageRating: avg(reviews.rating),
    })
    .from(reviews)
    .where(eq(reviews.status, "approved"));

  const total = Number(countRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, params.page), totalPages);
  const offset = (safePage - 1) * pageSize;

  const items = await db
    .select()
    .from(reviews)
    .where(whereClause)
    .orderBy(desc(reviews.createdAt))
    .limit(pageSize)
    .offset(offset);

  return {
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
    overallTotal: Number(statsRow?.totalAll ?? 0),
    averageRating: statsRow?.averageRating
      ? Math.round(Number(statsRow.averageRating) * 10) / 10
      : 0,
  };
}

export async function listReviewsForAdmin(status?: ReviewStatus | "all") {
  const db = getDb();
  const whereClause =
    status && status !== "all" ? eq(reviews.status, status) : undefined;

  const [items, counts] = await Promise.all([
    db
      .select()
      .from(reviews)
      .where(whereClause)
      .orderBy(desc(reviews.createdAt))
      .limit(100),
    db
      .select({
        status: reviews.status,
        total: count(),
      })
      .from(reviews)
      .groupBy(reviews.status),
  ]);

  const summary = {
    pending: 0,
    approved: 0,
    rejected: 0,
  };
  for (const row of counts) {
    summary[row.status] = Number(row.total);
  }

  return { items, summary };
}

export async function countPendingReviews(): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: count() })
    .from(reviews)
    .where(eq(reviews.status, "pending"));
  return Number(row?.total ?? 0);
}
