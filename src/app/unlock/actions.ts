"use server";

import { redirect } from "next/navigation";
import { ensureAccessSession } from "@/lib/auth/sessions";
import { clearUnlockFailures, isUnlockRateLimited, recordUnlockFailure } from "@/lib/auth/rate-limit";
import { capabilityTokenDigest, normalizeCapabilityToken } from "@/lib/security/crypto";
import { getServerEnv } from "@/lib/security/env";
import { assertSameOrigin } from "@/lib/security/origin";
import { securityLog } from "@/lib/security/log";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { unlockInputSchema } from "@/lib/validation/models";

export type UnlockState = { status: "idle" | "error" | "unavailable"; message?: string };
const invalidMessage = "The access code is invalid, expired, or no longer available.";

export async function unlockAction(_state: UnlockState, formData: FormData): Promise<UnlockState> {
  try {
    await assertSameOrigin();
    const parsed = unlockInputSchema.safeParse({ code: formData.get("code") });
    if (!parsed.success) return { status: "error", message: invalidMessage };
    if (await isUnlockRateLimited()) return { status: "error", message: invalidMessage };
    const normalized = normalizeCapabilityToken(parsed.data.code);
    if (!normalized) {
      await recordUnlockFailure();
      securityLog({ event: "token_rejected", outcome: "rejected", reason: "shape" });
      return { status: "error", message: invalidMessage };
    }
    const env = getServerEnv();
    const session = await ensureAccessSession();
    const { data, error } = await createServiceRoleClient().rpc("redeem_capability_token", {
      p_token_digest: capabilityTokenDigest(normalized, env.TOKEN_PEPPER),
      p_session_id: session.id,
    });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row?.redeemed) {
      await recordUnlockFailure();
      securityLog({ event: "token_rejected", outcome: "rejected", reason: "inactive" });
      return { status: "error", message: invalidMessage };
    }
    await clearUnlockFailures();
    securityLog({ event: "token_redeemed", outcome: "success", subjectId: row.token_id });
  } catch {
    securityLog({ event: "token_redeem", outcome: "error", reason: "backend" });
    return { status: "unavailable", message: "Protected content is temporarily unavailable. Please try again later." };
  }
  redirect("/cv");
}
