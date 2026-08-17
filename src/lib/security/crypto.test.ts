import { describe, expect, it } from "vitest";
import { capabilityTokenDigest, encodeCrockford, generateCapabilityToken, hmacDigest, normalizeCapabilityToken, rateLimitKey, sessionSecretDigest } from "./crypto";

describe("capability token crypto", () => {
  it("generates 160-bit, unambiguous, grouped tokens", () => {
    const values = new Set(Array.from({ length: 128 }, () => generateCapabilityToken()));
    expect(values.size).toBe(128);
    for (const token of values) expect(token).toMatch(/^CV-(?:[0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/);
  });

  it("encodes all bytes without ambiguous alphabet characters", () => {
    expect(encodeCrockford(Uint8Array.from({ length: 20 }, (_, i) => i))).toHaveLength(32);
    expect(encodeCrockford(new Uint8Array(20))).toBe("0".repeat(32));
  });

  it("normalizes spaces, separators, and ambiguous human input", () => {
    const canonical = "CV-0123-4567-89AB-CDEF-GHJK-MNPQ-RSTV-WXYZ";
    expect(normalizeCapabilityToken(" cv 0I23 4567 89ab cdef ghjk mnpq rstv wxyz ")).toBe(canonical);
    expect(normalizeCapabilityToken("short")).toBe("");
  });

  it("uses separate purpose domains and peppers", () => {
    const pepper = "p".repeat(32);
    const token = "CV-0123-4567-89AB-CDEF-GHJK-MNPQ-RSTV-WXYZ";
    expect(capabilityTokenDigest(token, pepper)).toHaveLength(64);
    expect(capabilityTokenDigest(token, pepper)).not.toBe(sessionSecretDigest(token, pepper));
    expect(hmacDigest("x", pepper, "a")).not.toBe(hmacDigest("x", pepper, "b"));
    expect(capabilityTokenDigest(token, pepper)).not.toBe(capabilityTokenDigest(token, "q".repeat(32)));
  });

  it("rotates pseudonymous rate-limit keys daily", () => {
    const secret = "s".repeat(32);
    expect(rateLimitKey("192.0.2.1", secret, new Date("2026-08-17T12:00:00Z"))).not.toBe(rateLimitKey("192.0.2.1", secret, new Date("2026-08-18T12:00:00Z")));
  });
});
