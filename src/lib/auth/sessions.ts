import "server-only";
import { cookies } from "next/headers";
import { accessCookieName } from "@/lib/auth/capabilities";
import { generateSessionSecret, sessionSecretDigest } from "@/lib/security/crypto";
import { getServerEnv } from "@/lib/security/env";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export type AccessSession = { id: string; secret: string; expiresAt: string };

export async function ensureAccessSession(): Promise<AccessSession> {
  const env = getServerEnv();
  const cookieStore = await cookies();
  const existing = cookieStore.get(accessCookieName())?.value;
  const supabase = createServiceRoleClient();
  if (existing && existing.length >= 32 && existing.length <= 128) {
    const digest = sessionSecretDigest(existing, env.SESSION_PEPPER);
    const { data } = await supabase.from("access_sessions").select("id,expires_at").eq("secret_digest", digest).is("revoked_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (data) return { id: data.id as string, secret: existing, expiresAt: data.expires_at as string };
  }

  const secret = generateSessionSecret();
  const digest = sessionSecretDigest(secret, env.SESSION_PEPPER);
  const expiresAt = new Date(Date.now() + env.ACCESS_SESSION_TTL_SECONDS * 1000).toISOString();
  const { data, error } = await supabase.from("access_sessions").insert({ secret_digest: digest, expires_at: expiresAt }).select("id").single();
  if (error || !data) throw new Error("Unable to create access session");
  cookieStore.set(accessCookieName(), secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: env.ACCESS_SESSION_TTL_SECONDS,
  });
  return { id: data.id as string, secret, expiresAt };
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const secret = cookieStore.get(accessCookieName())?.value;
  try {
    if (secret) {
      const env = getServerEnv();
      const digest = sessionSecretDigest(secret, env.SESSION_PEPPER);
      await createServiceRoleClient().from("access_sessions").update({ revoked_at: new Date().toISOString() }).eq("secret_digest", digest).is("revoked_at", null);
    }
  } finally {
    cookieStore.set(accessCookieName(), "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  }
}
