import { checkBotId } from "botid/server";
import { logger } from "@/core/observability/logger";

export async function verifyNotBot(context: string): Promise<boolean> {
  if (
    process.env.VITEST ||
    process.env.NODE_ENV === "test" ||
    (process.env.NODE_ENV !== "production" && !process.env.VERCEL)
  ) {
    return true;
  }

  try {
    const result = await checkBotId();
    if (result.isBot && !result.bypassed) {
      logger.warn("botid_blocked", {
        context,
        isVerifiedBot: result.isVerifiedBot,
        verifiedBotName:
          "verifiedBotName" in result ? result.verifiedBotName : undefined,
      });
      return false;
    }
    return true;
  } catch (err) {
    logger.warn("botid_check_unavailable", {
      context,
      error: err instanceof Error ? err.message : String(err),
    });
    // Evita bloquear `next start` fuera de Vercel (sin VERCEL_OIDC_TOKEN)
    return !process.env.VERCEL;
  }
}
