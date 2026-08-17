import { describe, expect, it } from "vitest";
import { capabilityTokenRecord } from "./tokens";

describe("token persistence record", () => {
  it("contains a digest and safe fragment but never the raw token", () => {
    const raw = "CV-0123-4567-89AB-CDEF-GHJK-MNPQ-RSTV-WXYZ";
    const record = capabilityTokenRecord(raw, "p".repeat(32), { label: "Test", notes: null, scopes: ["cv:read"], expiresAt: "2027-01-01T00:00:00.000Z", maxRedemptions: 2 });
    expect(record.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(record.display_prefix).toBe("CV-0123-4567…WXYZ");
    expect(JSON.stringify(record)).not.toContain(raw);
    expect(record).not.toHaveProperty("rawToken");
  });
});
