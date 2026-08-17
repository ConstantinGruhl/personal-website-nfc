import { timingSafeEqual } from "node:crypto";
import type { NfcVerification, NfcVerificationInput, NfcVerifier } from "./NfcVerifier";

export class MockNfcVerifier implements NfcVerifier {
  readonly mode = "mock" as const;
  constructor(private readonly secret: string, private readonly production = process.env.NODE_ENV === "production") {}

  async verify(input: NfcVerificationInput): Promise<NfcVerification | null> {
    if (this.production || !input.mock) return null;
    const left = Buffer.from(input.mock);
    const right = Buffer.from(this.secret);
    if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
    const parsed = input.counter ? Number.parseInt(input.counter, 10) : Math.floor(Date.now() / 1000);
    if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > 0xffffff) return null;
    return { tagIdentifier: "MOCK-DEVELOPMENT-TAG", counter: parsed, mode: "mock" };
  }
}
