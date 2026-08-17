import "server-only";
import { headers } from "next/headers";
import { rateLimitKey } from "@/lib/security/crypto";
import { getServerEnv } from "@/lib/security/env";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

async function requestAbuseKey(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const direct = requestHeaders.get("x-real-ip")?.trim();
  const identifier = forwarded || direct || "unavailable";
  return rateLimitKey(identifier, getServerEnv().RATE_LIMIT_SECRET);
}

export async function isUnlockRateLimited(): Promise<boolean> {
  const env = getServerEnv();
  const key = await requestAbuseKey();
  const { data, error } = await createServiceRoleClient().rpc("is_rate_limited", {
    p_abuse_key: key,
    p_max_failures: env.RATE_LIMIT_MAX_FAILURES,
  });
  if (error) throw new Error("Rate limit unavailable");
  return data === true;
}

export async function recordUnlockFailure(): Promise<void> {
  const env = getServerEnv();
  const key = await requestAbuseKey();
  const { error } = await createServiceRoleClient().rpc("record_rate_limit_failure", {
    p_abuse_key: key,
    p_window_seconds: env.RATE_LIMIT_WINDOW_SECONDS,
    p_max_failures: env.RATE_LIMIT_MAX_FAILURES,
    p_cooldown_seconds: env.RATE_LIMIT_COOLDOWN_SECONDS,
  });
  if (error) throw new Error("Rate limit unavailable");
}

export async function clearUnlockFailures(): Promise<void> {
  const key = await requestAbuseKey();
  await createServiceRoleClient().from("rate_limits").delete().eq("abuse_key", key);
}
