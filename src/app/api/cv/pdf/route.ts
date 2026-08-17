import { protectedHeaders, requireCapability } from "@/lib/auth/capabilities";
import { getServerEnv } from "@/lib/security/env";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireCapability("cv:download");
  if (access.status !== "granted") return new Response("Not authorized", { status: access.status === "unavailable" ? 503 : 403, headers: protectedHeaders() });
  try {
    const env = getServerEnv();
    const { data, error } = await createServiceRoleClient().storage.from(env.CV_STORAGE_BUCKET).download(env.CV_STORAGE_OBJECT);
    if (error || !data) return new Response("Private PDF is not available.", { status: 404, headers: protectedHeaders() });
    return new Response(data.stream(), { headers: protectedHeaders({ "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=private-cv.pdf", "Content-Length": String(data.size) }) });
  } catch { return new Response("Protected content is temporarily unavailable.", { status: 503, headers: protectedHeaders() }); }
}
