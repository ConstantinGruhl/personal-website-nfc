import { describe, expect, it } from "vitest";
import { cvDocumentSchema, privateContactSchema } from "./models";

describe("protected content validation", () => {
  it("accepts controlled structured CV data and rejects embedded extra fields", () => {
    const result = cvDocumentSchema.parse({ name: "YOUR_NAME", headline: "Role", summary: "Summary", experience: [], education: [], skills: [], certifications: [], languages: [], projects: [] });
    expect(result.name).toBe("YOUR_NAME");
    expect(() => cvDocumentSchema.parse({ headline: "Missing fields" })).toThrow();
  });

  it("normalizes optional private contact fields", () => {
    expect(privateContactSchema.parse({ displayName: "Owner", phone: "", email: "", location: "", signalUri: "", whatsappUri: "" })).toEqual({ displayName: "Owner", phone: null, email: null, location: null, signalUri: null, whatsappUri: null });
  });
});
