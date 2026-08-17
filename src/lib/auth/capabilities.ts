import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import type { CapabilityScope } from "@/lib/auth/scopes";
import { getServerEnv, ServerConfigurationError } from "@/lib/security/env";
import { sessionSecretDigest } from "@/lib/security/crypto";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export type CapabilityResult =
  | { status: "granted"; sessionId: string }
  | { status: "denied" }
  | { status: "unavailable" };

export const accessCookieName = () => process.env.NODE_ENV === "production" ? "__Host-access" : "access-dev";

export const requireCapability = cache(async (scope: CapabilityScope): Promise<CapabilityResult> => {
  try {
    const secret = (await cookies()).get(accessCookieName())?.value;
    if (!secret || secret.length < 32 || secret.length > 128) return { status: "denied" };
    const env = getServerEnv();
    const digest = sessionSecretDigest(secret, env.SESSION_PEPPER);
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase.rpc("authorize_access_session", { p_secret_digest: digest, p_scope: scope });
    if (error) return { status: "unavailable" };
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.authorized || typeof row.session_id !== "string") return { status: "denied" };
    return { status: "granted", sessionId: row.session_id };
  } catch (error) {
    if (error instanceof ServerConfigurationError) return { status: "unavailable" };
    return { status: "unavailable" };
  }
});

export function protectedHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return headers;
}
