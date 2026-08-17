import { describe, expect, it } from "vitest";
import { createVcard, safeVcardFilename } from "./vcard";

describe("vCard", () => {
  it("creates an interoperable CRLF-delimited vCard and escapes fields", () => {
    const card = createVcard({ displayName: "Owner, Example", phone: "+00 123", email: "owner@example.invalid", location: "City; Region", signalUri: null, whatsappUri: null });
    expect(card).toContain("BEGIN:VCARD\r\nVERSION:3.0\r\n");
    expect(card).toContain("FN:Owner\\, Example");
    expect(card).toContain("ADR;TYPE=WORK:;;;City\\; Region;;;");
    expect(card).toContain("TEL;TYPE=CELL,VOICE:+00 123");
    expect(card.endsWith("END:VCARD\r\n")).toBe(true);
  });

  it("produces a header-safe filename", () => {
    expect(safeVcardFilename("../../Owner \"Name\"")).toBe("Owner-Name.vcf");
  });
});
