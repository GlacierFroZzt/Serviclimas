import { handleSchedule } from "@vercel/schedules";
import { logger } from "@/core/observability/logger";
import { generateDueReminders } from "@/modules/maintenance/service";

export const dynamic = "force-dynamic";

export const POST = handleSchedule(async (metadata) => {
  const result = await generateDueReminders({
    executionId: metadata.executionId,
    scheduleName: metadata.name,
    scheduledAt: metadata.scheduledAt,
  });

  logger.info("schedule_daily_reminders_finished", {
    executionId: metadata.executionId,
    scheduleName: metadata.name,
    skipped: result.skipped,
    createdCount: result.createdCount,
    breakdown: result.breakdown,
  });
});
