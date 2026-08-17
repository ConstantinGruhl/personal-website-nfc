import { cmac, ecb } from "@noble/ciphers/aes.js";
import { constantTimeHexEqual } from "@/lib/security/crypto";
import { nfcRequestSchema } from "@/lib/validation/models";
import type { NfcVerification, NfcVerificationInput, NfcVerifier } from "./NfcVerifier";

function fromHex(value: string): Uint8Array {
  return Uint8Array.from(Buffer.from(value, "hex"));
}

function toHex(value: Uint8Array): string {
  return Buffer.from(value).toString("hex").toUpperCase();
}

export function truncateNxpCmac(value: Uint8Array): Uint8Array {
  if (value.length !== 16) throw new Error("NXP SDM CMAC requires a 16-byte full CMAC");
  return Uint8Array.from([value[1]!, value[3]!, value[5]!, value[7]!, value[9]!, value[11]!, value[13]!, value[15]!]);
}

export function deriveSdmMacSessionKey(fileReadKey: Uint8Array, uid: Uint8Array, counterLe: Uint8Array): Uint8Array {
  if (fileReadKey.length !== 16 || uid.length !== 7 || counterLe.length !== 3) throw new Error("Invalid NTAG 424 key derivation input");
  const sv2 = Uint8Array.from([0x3c, 0xc3, 0x00, 0x01, 0x00, 0x80, ...uid, ...counterLe]);
  return cmac(sv2, fileReadKey);
}

export type Ntag424Configuration = {
  metaReadKeyHex: string;
  fileReadKeyHex: string;
  tagIdentifierHex: string;
};

/**
 * Verifies the exact encrypted-PICC + encrypted-file-data + truncated-CMAC
 * profile documented in AN12196 rev. 2.0, table 5. The authenticated bytes are
 * the ASCII SDM encrypted-file placeholder followed by the literal `&cmac=`.
 */
export class Ntag424Verifier implements NfcVerifier {
  readonly mode = "ntag424" as const;
  private readonly metaReadKey: Uint8Array;
  private readonly fileReadKey: Uint8Array;
  private readonly tagIdentifier: string;

  constructor(config: Ntag424Configuration) {
    this.metaReadKey = fromHex(config.metaReadKeyHex);
    this.fileReadKey = fromHex(config.fileReadKeyHex);
    this.tagIdentifier = config.tagIdentifierHex.toUpperCase();
    if (this.metaReadKey.length !== 16 || this.fileReadKey.length !== 16 || !/^[0-9A-F]{14}$/.test(this.tagIdentifier)) throw new Error("Invalid NTAG 424 configuration");
  }

  async verify(input: NfcVerificationInput): Promise<NfcVerification | null> {
    const parsed = nfcRequestSchema.safeParse(input);
    if (!parsed.success) return null;
    try {
      const encryptedPicc = fromHex(parsed.data.picc_data);
      const decrypted = ecb(this.metaReadKey, { disablePadding: true }).decrypt(encryptedPicc);
      const tagByte = decrypted[0];
      if (tagByte !== 0xc7) return null; // UID + SDMReadCtr mirrored, seven-byte UID.
      const uid = decrypted.slice(1, 8);
      const counterLe = decrypted.slice(8, 11);
      const uidHex = toHex(uid);

      const sessionMacKey = deriveSdmMacSessionKey(this.fileReadKey, uid, counterLe);
      // Case is significant because these are the exact ASCII bytes exposed by the tag.
      const macInput = new TextEncoder().encode(`${parsed.data.enc}&cmac=`);
      const expected = toHex(truncateNxpCmac(cmac(macInput, sessionMacKey)));
      if (!constantTimeHexEqual(expected, parsed.data.cmac)) return null;
      if (uidHex !== this.tagIdentifier) return null;

      const counter = counterLe[0]! | (counterLe[1]! << 8) | (counterLe[2]! << 16);
      return { tagIdentifier: uidHex, counter, mode: "ntag424" };
    } catch {
      return null;
    }
  }
}
