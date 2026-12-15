import { eq } from "drizzle-orm";
import { getDb } from "@/core/db";
import { logger } from "@/core/observability/logger";
import { settings } from "./schema";
import {
  BUSINESS_SETTINGS_KEY,
  DEFAULT_BUSINESS_SETTINGS,
  type BusinessSettings,
} from "./defaults";

export async function getBusinessSettings(): Promise<BusinessSettings> {
  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(settings)
      .where(eq(settings.key, BUSINESS_SETTINGS_KEY))
      .limit(1);

    if (!row || typeof row.value !== "object" || row.value === null) {
      return DEFAULT_BUSINESS_SETTINGS;
    }

    return {
      ...DEFAULT_BUSINESS_SETTINGS,
      ...(row.value as Partial<BusinessSettings>),
    };
  } catch (err) {
    logger.error("settings_read_failed", err);
    return DEFAULT_BUSINESS_SETTINGS;
  }
}

export async function saveBusinessSettings(
  nextValue: BusinessSettings
): Promise<BusinessSettings> {
  const db = getDb();
  await db
    .insert(settings)
    .values({
      key: BUSINESS_SETTINGS_KEY,
      value: nextValue,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: settings.key,
      set: {
        value: nextValue,
        updatedAt: new Date(),
      },
    });
  return nextValue;
}
