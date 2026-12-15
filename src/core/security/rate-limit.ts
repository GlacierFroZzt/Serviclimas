import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";
import { getRedisConfig } from "@/core/config/env";
import { logger } from "@/core/observability/logger";

type LimiterKind = "review" | "quote" | "mutation" | "geocode" | "coupon";

let redisClient: Redis | null = null;
const limiters = new Map<LimiterKind, Ratelimit>();

function getRedis(): Redis | null {
  if (redisClient) return redisClient;
  const cfg = getRedisConfig();
  if (!cfg) return null;
  redisClient = new Redis({ url: cfg.url, token: cfg.token });
  return redisClient;
}

function getLimiter(kind: LimiterKind): Ratelimit | null {
  const existing = limiters.get(kind);
  if (existing) return existing;

  const redis = getRedis();
  if (!redis) return null;

  const config: Record<LimiterKind, { requests: number; window: "1 m" | "10 m" | "1 h" }> = {
    review: { requests: 3, window: "10 m" },
    quote: { requests: 10, window: "10 m" },
    mutation: { requests: 30, window: "1 m" },
    geocode: { requests: 25, window: "1 m" },
    coupon: { requests: 20, window: "10 m" },
  };

  const { requests, window } = config[kind];
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    prefix: `serviclimas:rl:${kind}`,
    analytics: false,
  });

  limiters.set(kind, limiter);
  return limiter;
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return h.get("x-real-ip") ?? "unknown";
}

export async function checkRateLimit(
  kind: LimiterKind,
  identifier?: string
): Promise<{ allowed: boolean; remaining: number }> {
  const limiter = getLimiter(kind);
  if (!limiter) {
    return { allowed: true, remaining: 999 };
  }
  try {
    const key = identifier ?? (await getClientIp());
    const result = await limiter.limit(key);
    return { allowed: result.success, remaining: result.remaining };
  } catch (err) {
    logger.warn("rate_limit_unavailable", {
      kind,
      error: err instanceof Error ? err.message : String(err),
    });
    return { allowed: true, remaining: 1 };
  }
}
