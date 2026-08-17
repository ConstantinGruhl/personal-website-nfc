import { NextResponse } from "next/server";
import { protectedHeaders } from "@/lib/auth/capabilities";
import { ensureAccessSession } from "@/lib/auth/sessions";
import { createNfcVerifier } from "@/lib/nfc/verifier-factory";
import { getServerEnv } from "@/lib/security/env";
import { securityLog } from "@/lib/security/log";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export const dynamic = "force-dynamic";

function cleanRedirect(request: Request) {
  return NextResponse.redirect(new URL("/", request.url), { status: 303, headers: protectedHeaders() });
}

export async function GET(request: Request) {
  try {
    const verifier = createNfcVerifier();
    if (!verifier) return cleanRedirect(request);
    const url = new URL(request.url);
    const input = Object.fromEntries(url.searchParams.entries());
    const verified = await verifier.verify(input);
    if (!verified) {
      securityLog({ event: "nfc_rejected", outcome: "rejected", reason: "verification" });
      return cleanRedirect(request);
    }
    const session = await ensureAccessSession();
    const grantExpiresAt = new Date(Date.now() + getServerEnv().NFC_GRANT_TTL_SECONDS * 1000).toISOString();
    const { data, error } = await createServiceRoleClient().rpc("accept_nfc_tap", {
      p_tag_identifier: verified.tagIdentifier,
      p_counter: verified.counter,
      p_session_id: session.id,
      p_grant_expires_at: grantExpiresAt,
    });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row?.accepted) {
      securityLog({ event: "nfc_replay_rejected", outcome: "rejected", reason: "counter_or_tag" });
      return cleanRedirect(request);
    }
    securityLog({ event: "nfc_verified", outcome: "success", subjectId: row.tag_id });
    return cleanRedirect(request);
  } catch {
    securityLog({ event: "nfc_verification", outcome: "error", reason: "backend" });
    return cleanRedirect(request);
  }
}
