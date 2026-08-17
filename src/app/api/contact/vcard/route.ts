import { protectedHeaders, requireCapability } from "@/lib/auth/capabilities";
import { createVcard, safeVcardFilename } from "@/lib/contact/vcard";
import { getPrivateContact } from "@/lib/data/private-content";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireCapability("contact:vcard");
  if (access.status !== "granted") return new Response("Not authorized", { status: access.status === "unavailable" ? 503 : 403, headers: protectedHeaders() });
  try {
    const contact = await getPrivateContact();
    if (!contact) return new Response("Contact is not configured", { status: 404, headers: protectedHeaders() });
    return new Response(createVcard(contact), {
      headers: protectedHeaders({
        "Content-Type": "text/vcard; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeVcardFilename(contact.displayName)}"`,
      }),
    });
  } catch {
    return new Response("Protected content is temporarily unavailable.", { status: 503, headers: protectedHeaders() });
  }
}
