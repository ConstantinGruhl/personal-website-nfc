import "server-only";
import { getNfcEnv } from "@/lib/security/env";
import type { NfcVerifier } from "./NfcVerifier";
import { MockNfcVerifier } from "./MockNfcVerifier";
import { Ntag424Verifier } from "./Ntag424Verifier";

export function createNfcVerifier(): NfcVerifier | null {
  const env = getNfcEnv();
  if (env.NFC_MODE === "disabled") return null;
  if (env.NFC_MODE === "mock") return new MockNfcVerifier(env.NFC_MOCK_SECRET);
  return new Ntag424Verifier({ metaReadKeyHex: env.NFC_SDM_META_READ_KEY, fileReadKeyHex: env.NFC_SDM_FILE_READ_KEY, tagIdentifierHex: env.NFC_TAG_IDENTIFIER });
}
