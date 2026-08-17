import "server-only";
import { cvDocumentSchema, privateContactSchema, type CvDocument, type PrivateContact } from "@/lib/validation/models";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export async function getPrivateContact(): Promise<PrivateContact | null> {
  const { data, error } = await createServiceRoleClient().from("private_contact").select("display_name,phone,email,location,signal_uri,whatsapp_uri").limit(1).maybeSingle();
  if (error) throw new Error("Private contact unavailable");
  if (!data) return null;
  return privateContactSchema.parse({
    displayName: data.display_name,
    phone: data.phone,
    email: data.email,
    location: data.location,
    signalUri: data.signal_uri,
    whatsappUri: data.whatsapp_uri,
  });
}

export async function getCurrentCv(): Promise<CvDocument | null> {
  const { data, error } = await createServiceRoleClient().from("cv_documents").select("content").eq("is_current", true).limit(1).maybeSingle();
  if (error) throw new Error("CV unavailable");
  if (!data) return null;
  return cvDocumentSchema.parse(data.content);
}
