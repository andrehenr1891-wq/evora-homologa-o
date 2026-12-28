interface RateLimitBucket {
  count: number;
  resetAtMs: number;
}

const buckets = new Map<string, RateLimitBucket>();

/**
 * Deterministic in-memory sliding-window rate limiter with automatic pruning.
 * Protects server endpoints against brute-force coupon guessing and duplicate checkout bursts.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now(),
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets.entries()) {
      if (bucket.resetAtMs <= nowMs) {
        buckets.delete(bucketKey);
      }
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAtMs <= nowMs) {
    buckets.set(key, { count: 1, resetAtMs: nowMs + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
  };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}
