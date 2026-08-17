import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function randomTokenBytes(size = 20): Uint8Array {
  if (size < 16) throw new Error("Capability tokens require at least 128 bits");
  return randomBytes(size);
}

export function encodeCrockford(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += CROCKFORD_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += CROCKFORD_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

export function generateCapabilityToken(): string {
  const encoded = encodeCrockford(randomTokenBytes(20));
  return `CV-${encoded.match(/.{1,4}/g)?.join("-") ?? encoded}`;
}

export function normalizeCapabilityToken(input: string): string {
  const normalized = input
    .trim()
    .toUpperCase()
    .replace(/[\s-_]+/g, "")
    .replaceAll("O", "0")
    .replace(/[IL]/g, "1");
  const body = normalized.startsWith("CV") ? normalized.slice(2) : normalized;
  if (!/^[0-9A-HJKMNP-TV-Z]{32}$/.test(body)) return "";
  return `CV-${body.match(/.{4}/g)?.join("-") ?? body}`;
}

export function hmacDigest(value: string, pepper: string, purpose: string): string {
  return createHmac("sha256", pepper).update(`${purpose}\0${value}`, "utf8").digest("hex");
}

export function capabilityTokenDigest(normalizedToken: string, pepper: string): string {
  return hmacDigest(normalizedToken, pepper, "capability-token-v1");
}

export function sessionSecretDigest(secret: string, pepper: string): string {
  return hmacDigest(secret, pepper, "access-session-v1");
}

export function generateSessionSecret(): string {
  return randomBytes(32).toString("base64url");
}

export function rateLimitKey(identifier: string, secret: string, now = new Date()): string {
  const bucket = now.toISOString().slice(0, 10);
  return hmacDigest(`${bucket}:${identifier}`, secret, "rate-limit-v1").slice(0, 40);
}

export function constantTimeHexEqual(left: string, right: string): boolean {
  if (!/^[0-9a-f]+$/i.test(left) || !/^[0-9a-f]+$/i.test(right) || left.length !== right.length) return false;
  return timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));
}
