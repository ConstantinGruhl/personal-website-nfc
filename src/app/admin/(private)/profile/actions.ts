"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/owner";
import { assertSameOrigin } from "@/lib/security/origin";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { privateContactSchema } from "@/lib/validation/models";

export async function updateContactAction(formData: FormData) {
  await Promise.all([requireOwner(), assertSameOrigin()]);
  const parsed = privateContactSchema.safeParse({ displayName: formData.get("displayName"), phone: formData.get("phone"), email: formData.get("email"), location: formData.get("location"), signalUri: formData.get("signalUri"), whatsappUri: formData.get("whatsappUri") });
  if (!parsed.success) throw new Error("Invalid contact data");
  const db = createServiceRoleClient();
  const { data } = await db.from("private_contact").select("id").limit(1).maybeSingle();
  const values = { display_name: parsed.data.displayName, phone: parsed.data.phone, email: parsed.data.email, location: parsed.data.location, signal_uri: parsed.data.signalUri, whatsapp_uri: parsed.data.whatsappUri, updated_at: new Date().toISOString() };
  if (data) await db.from("private_contact").update(values).eq("id", data.id);
  else await db.from("private_contact").insert(values);
  revalidatePath("/admin/profile");
}
