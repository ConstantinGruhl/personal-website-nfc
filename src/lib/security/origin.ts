import "server-only";
import { headers } from "next/headers";

export async function assertSameOrigin(): Promise<void> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "production" ? "https" : "http");
  if (!origin || !host) throw new Error("Invalid request origin");
  const parsed = new URL(origin);
  if (parsed.origin !== `${proto}://${host}`) throw new Error("Invalid request origin");
}
