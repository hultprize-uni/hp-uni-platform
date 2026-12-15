// Límite de envíos (rate limiting) para el registro público (Issue #31).
// Lógica pura sin dependencia de framework para facilitar pruebas y un futuro store distribuido.

export type RateLimitConfig = {
  maxAttempts: number;
  windowMs: number;
};

export type RateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; remaining: 0; retryAfterSeconds: number; resetAt: number };

export interface RateLimitStore {
  consume(key: string, config: RateLimitConfig, nowMs?: number): RateLimitResult;
  reset(key?: string): void;
}

export const DEFAULT_RATE_LIMIT_MAX = 5;
export const DEFAULT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutos

export function getRateLimitConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): RateLimitConfig {
  const parsedMax = Number.parseInt(env.REGISTRATION_RATE_LIMIT_MAX ?? "", 10);
  const parsedWindow = Number.parseInt(env.REGISTRATION_RATE_LIMIT_WINDOW_MS ?? "", 10);

  return {
    maxAttempts:
      Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : DEFAULT_RATE_LIMIT_MAX,
    windowMs:
      Number.isFinite(parsedWindow) && parsedWindow >= 1000
        ? parsedWindow
        : DEFAULT_RATE_LIMIT_WINDOW_MS,
  };
}

export function extractClientIp(
  headerGetter: { get(name: string): string | null }
): string {
  const forwarded = headerGetter.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = headerGetter.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

type Bucket = {
  count: number;
  resetAt: number;
};

export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, Bucket>();

  consume(key: string, config: RateLimitConfig, nowMs = Date.now()): RateLimitResult {
    this.pruneExpired(nowMs);

    const normalizedKey = key.trim() || "unknown";
    const existing = this.buckets.get(normalizedKey);

    if (!existing || nowMs >= existing.resetAt) {
      const resetAt = nowMs + config.windowMs;
      this.buckets.set(normalizedKey, { count: 1, resetAt });
      return {
        allowed: true,
        remaining: Math.max(0, config.maxAttempts - 1),
        resetAt,
      };
    }

    if (existing.count >= config.maxAttempts) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000));
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
        resetAt: existing.resetAt,
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, config.maxAttempts - existing.count),
      resetAt: existing.resetAt,
    };
  }

  reset(key?: string): void {
    if (key === undefined) {
      this.buckets.clear();
      return;
    }
    this.buckets.delete(key);
  }

  private pruneExpired(nowMs: number): void {
    // Limpieza simple para evitar acumulación indefinida de claves vencidas en memoria.
    if (this.buckets.size < 500) return;
    for (const [key, bucket] of this.buckets) {
      if (nowMs >= bucket.resetAt) this.buckets.delete(key);
    }
  }
}

const globalForRateLimit = globalThis as unknown as {
  registrationRateLimitStore?: InMemoryRateLimitStore;
};

export const registrationRateLimitStore =
  globalForRateLimit.registrationRateLimitStore ?? new InMemoryRateLimitStore();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.registrationRateLimitStore = registrationRateLimitStore;
}
