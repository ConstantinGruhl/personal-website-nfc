import { NextResponse } from "next/server";
import { protectedHeaders, requireCapability } from "@/lib/auth/capabilities";
import { getPrivateContact } from "@/lib/data/private-content";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await requireCapability("contact:read");
  if (access.status === "denied") return NextResponse.json({ error: "Not authorized" }, { status: 401, headers: protectedHeaders() });
  if (access.status === "unavailable") return NextResponse.json({ error: "Protected content is temporarily unavailable." }, { status: 503, headers: protectedHeaders() });
  try {
    const [contact, vcard] = await Promise.all([getPrivateContact(), requireCapability("contact:vcard")]);
    if (!contact) return NextResponse.json({ error: "Contact is not configured." }, { status: 404, headers: protectedHeaders() });
    return NextResponse.json({ ...contact, canDownloadVcard: vcard.status === "granted" }, { headers: protectedHeaders() });
  } catch {
    return NextResponse.json({ error: "Protected content is temporarily unavailable." }, { status: 503, headers: protectedHeaders() });
  }
}
