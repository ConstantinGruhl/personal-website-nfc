import { NextResponse } from "next/server";
import { protectedHeaders } from "@/lib/auth/capabilities";
import { revokeCurrentSession } from "@/lib/auth/sessions";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return new Response("Invalid request", { status: 403, headers: protectedHeaders() });
  try { await revokeCurrentSession(); } catch { /* Expire the browser cookie even if the backend is down. */ }
  return NextResponse.redirect(new URL("/", request.url), { status: 303, headers: protectedHeaders() });
}
