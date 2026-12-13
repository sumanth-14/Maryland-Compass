import "server-only";
import { createHash } from "node:crypto";
import { createServerClient } from "@/lib/supabase/server";

export const RATE_LIMITS = { perMinute: 10, perDay: 100, globalPerDay: 2000 };

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

async function hit(key: string, limit: number, windowSeconds: number) {
  const { data, error } = await createServerClient().rpc("rate_limit_hit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`rate_limit_hit failed: ${error.message}`);
  const row = (data as Array<{ allowed: boolean; retry_after_seconds: number }>)[0];
  return { allowed: row.allowed, retryAfterSeconds: row.retry_after_seconds };
}

export async function checkRateLimit(
  ip: string,
  opts?: { prefix?: string; limits?: typeof RATE_LIMITS }
): Promise<RateLimitResult> {
  const prefix = opts?.prefix ?? "";
  const limits = opts?.limits ?? RATE_LIMITS;
  // Only a hash of the address is ever stored.
  const id = createHash("sha256").update(ip).digest("hex").slice(0, 32);

  // One at a time: a request denied by the minute limit must not use up daily quota.
  const minute = await hit(`${prefix}ip:${id}:min`, limits.perMinute, 60);
  if (!minute.allowed) return { allowed: false, retryAfterSeconds: minute.retryAfterSeconds };
  const day = await hit(`${prefix}ip:${id}:day`, limits.perDay, 86400);
  if (!day.allowed) return { allowed: false, retryAfterSeconds: day.retryAfterSeconds };
  return { allowed: true };
}

// The cost cap counts only requests that will actually reach the models: the route calls
// this after the IP check and validation, so one noisy visitor cannot burn it for everyone.
export async function checkGlobalLimit(opts?: {
  prefix?: string;
  limits?: typeof RATE_LIMITS;
}): Promise<RateLimitResult> {
  const prefix = opts?.prefix ?? "";
  const limits = opts?.limits ?? RATE_LIMITS;
  const result = await hit(`${prefix}global:day`, limits.globalPerDay, 86400);
  return result.allowed ? { allowed: true } : { allowed: false, retryAfterSeconds: result.retryAfterSeconds };
}
