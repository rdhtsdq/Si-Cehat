interface QuotaRecord {
  count: number;
  resetTime: number;
}

const buckets = new Map<string, QuotaRecord>();

function nextMidnight(fromMs: number): number {
  const d = new Date(fromMs);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() + 1,
    0,
    0,
    0,
    0
  ).getTime();
}

// Cleanup expired buckets periodically to avoid unbounded memory growth.
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, record] of buckets.entries()) {
    if (now >= record.resetTime) buckets.delete(key);
  }
}, 60 * 60 * 1000);

if (cleanupInterval && typeof cleanupInterval.unref === "function") {
  cleanupInterval.unref();
}

export interface DailyQuotaResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * In-memory daily quota keyed by identity (authenticated user id or IP).
 * Consumes one unit per call when the quota is available.
 */
export function checkDailyQuota(
  identity: string,
  max: number,
  now: number = Date.now()
): DailyQuotaResult {
  const safeMax = Math.max(1, Math.floor(max));
  let record = buckets.get(identity);

  if (!record || now >= record.resetTime) {
    record = { count: 0, resetTime: nextMidnight(now) };
    buckets.set(identity, record);
  }

  record.count += 1;

  return {
    allowed: record.count <= safeMax,
    remaining: Math.max(0, safeMax - record.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((record.resetTime - now) / 1000)
    ),
  };
}

/** Test helper: clears all quota buckets. */
export function resetDailyQuotaForTests(): void {
  buckets.clear();
}
