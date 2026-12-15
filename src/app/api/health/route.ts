import { sql } from "drizzle-orm";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok", db: "connected" });
  } catch (err) {
    logger.error("healthcheck_failed", err);
    return Response.json({ status: "error", db: "unreachable" }, { status: 503 });
  }
}
