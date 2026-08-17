"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/owner";
import { tokenCreatableScopes } from "@/lib/auth/scopes";
import { generateCapabilityToken } from "@/lib/security/crypto";
import { capabilityTokenRecord } from "@/lib/auth/tokens";
import { getServerEnv } from "@/lib/security/env";
import { assertSameOrigin } from "@/lib/security/origin";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { createTokenSchema } from "@/lib/validation/models";

export type CreateTokenState = { status: "idle" | "error" | "created"; message?: string; rawToken?: string };

export async function createTokenAction(_state: CreateTokenState, formData: FormData): Promise<CreateTokenState> {
  try {
    await Promise.all([requireOwner(), assertSameOrigin()]);
    const expiry = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(formData.get("expires"));
    const maxRaw = String(formData.get("maxRedemptions") ?? "").trim();
    const scopes = formData.getAll("scopes").map(String).filter((scope) => tokenCreatableScopes.includes(scope as (typeof tokenCreatableScopes)[number]));
    const parsed = createTokenSchema.safeParse({ label: formData.get("label"), notes: formData.get("notes"), scopes, expiresAt: expiry.success ? `${expiry.data}T23:59:59.999Z` : "", maxRedemptions: maxRaw ? Number(maxRaw) : null });
    if (!parsed.success || new Date(parsed.data.expiresAt) <= new Date()) return { status: "error", message: "Check the label, scopes, future expiry, and redemption limit." };
    const rawToken = generateCapabilityToken();
    const record = capabilityTokenRecord(rawToken, getServerEnv().TOKEN_PEPPER, parsed.data);
    const { error } = await createServiceRoleClient().from("capability_tokens").insert(record);
    if (error) return { status: "error", message: "The access code could not be created." };
    revalidatePath("/admin/tokens");
    return { status: "created", message: "This code cannot be shown again. Copy it now.", rawToken };
  } catch { return { status: "error", message: "The access code service is unavailable." }; }
}

export async function revokeTokenAction(formData: FormData) {
  await Promise.all([requireOwner(), assertSameOrigin()]);
  const id = z.uuid().parse(formData.get("id"));
  const db = createServiceRoleClient();
  const now = new Date().toISOString();
  await db.from("capability_tokens").update({ revoked_at: now }).eq("id", id).is("revoked_at", null);
  await db.from("session_grants").update({ revoked_at: now }).eq("source_type", "capability_token").eq("source_id", id).is("revoked_at", null);
  await db.from("audit_events").insert({ event_type: "token_revoked", outcome: "success", subject_type: "capability_token", subject_id: id });
  revalidatePath("/admin/tokens");
}
