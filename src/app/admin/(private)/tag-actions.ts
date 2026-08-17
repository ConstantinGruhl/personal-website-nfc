"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/owner";
import { assertSameOrigin } from "@/lib/security/origin";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export async function setNfcTagEnabledAction(formData: FormData) {
  await Promise.all([requireOwner(), assertSameOrigin()]);
  const parsed = z.object({ id: z.uuid(), enabled: z.enum(["true", "false"]) }).parse({ id: formData.get("id"), enabled: formData.get("enabled") });
  const enabled = parsed.enabled === "true";
  const db = createServiceRoleClient();
  const { data } = await db.from("nfc_tags").update({ enabled, updated_at: new Date().toISOString() }).eq("id", parsed.id).select("id").single();
  if (data) {
    if (!enabled) await db.from("session_grants").update({ revoked_at: new Date().toISOString() }).eq("source_type", "nfc").eq("source_id", data.id).is("revoked_at", null);
    await db.from("audit_events").insert({ event_type: enabled ? "nfc_tag_enabled" : "nfc_tag_disabled", outcome: "success", subject_type: "nfc_tag", subject_id: data.id });
  }
  revalidatePath("/admin");
}
