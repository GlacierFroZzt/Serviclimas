import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { auditLogs } from "./schema";

export async function recordAuditLog(params: {
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  diff?: Record<string, unknown>;
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      actorId: params.actorId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      diff: params.diff ?? null,
    });
  } catch (err) {
    logger.warn("audit_log_insert_failed", {
      action: params.action,
      entity: params.entity,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
