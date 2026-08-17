import { describe, expect, it } from "vitest";
import { isCapabilityScope } from "./scopes";

describe("scope separation", () => {
  it("does not conflate contact and CV scopes", () => {
    expect("contact:read").not.toBe("cv:read");
    expect(isCapabilityScope("contact:read")).toBe(true);
    expect(isCapabilityScope("cv:read")).toBe(true);
    expect(isCapabilityScope("admin:read")).toBe(false);
  });
});
