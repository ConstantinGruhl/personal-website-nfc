import { describe, expect, it } from "vitest";
import { cmac } from "@noble/ciphers/aes.js";
import { MockNfcVerifier } from "./MockNfcVerifier";
import { deriveSdmMacSessionKey, Ntag424Verifier, truncateNxpCmac } from "./Ntag424Verifier";

const zeroKey = "00000000000000000000000000000000";

describe("NTAG 424 DNA SDM", () => {
  it("matches the NXP AN12196 rev 2.0 session-key vector", () => {
    const key = Uint8Array.from(Buffer.from("5ACE7E50AB65D5D51FD5BF5A16B8205B", "hex"));
    const uid = Uint8Array.from(Buffer.from("04C767F2066180", "hex"));
    const ctr = Uint8Array.from(Buffer.from("010000", "hex"));
    expect(Buffer.from(deriveSdmMacSessionKey(key, uid, ctr)).toString("hex").toUpperCase()).toBe("3A3E8110E05311F7A3FCF0D969BF2B48");
  });

  it("matches the complete encrypted PICC + SDM MAC vector in AN12196 table 5", async () => {
    const verifier = new Ntag424Verifier({ metaReadKeyHex: zeroKey, fileReadKeyHex: zeroKey, tagIdentifierHex: "04958CAA5C5E80" });
    await expect(verifier.verify({ picc_data: "FD91EC264309878BE6345CBE53BADF40", enc: "CEE9A53E3E463EF1F459635736738962", cmac: "ECC1E7F6C6C73BF6" })).resolves.toEqual({ tagIdentifier: "04958CAA5C5E80", counter: 8, mode: "ntag424" });
  });

  it("rejects invalid MAC, malformed data, and an unknown configured UID", async () => {
    const verifier = new Ntag424Verifier({ metaReadKeyHex: zeroKey, fileReadKeyHex: zeroKey, tagIdentifierHex: "04958CAA5C5E80" });
    await expect(verifier.verify({ picc_data: "FD91EC264309878BE6345CBE53BADF40", enc: "CEE9A53E3E463EF1F459635736738962", cmac: "0000000000000000" })).resolves.toBeNull();
    await expect(verifier.verify({ picc_data: "bad", enc: "bad", cmac: "bad" })).resolves.toBeNull();
    const unknown = new Ntag424Verifier({ metaReadKeyHex: zeroKey, fileReadKeyHex: zeroKey, tagIdentifierHex: "04AABBCCDDEEFF" });
    await expect(unknown.verify({ picc_data: "FD91EC264309878BE6345CBE53BADF40", enc: "CEE9A53E3E463EF1F459635736738962", cmac: "ECC1E7F6C6C73BF6" })).resolves.toBeNull();
  });

  it("uses the NXP odd-byte CMAC truncation", () => {
    const full = Uint8Array.from(Buffer.from("81EC45C175E72FF6FAC61BC7AB3BAEF6", "hex"));
    expect(Buffer.from(truncateNxpCmac(full)).toString("hex").toUpperCase()).toBe("ECC1E7F6C6C73BF6");
    expect(cmac.outputLen).toBe(16);
  });
});

describe("mock NFC isolation", () => {
  it("works in development but fails closed in production", async () => {
    const secret = "development-secret-with-at-least-32-characters";
    await expect(new MockNfcVerifier(secret, false).verify({ mock: secret, counter: "3" })).resolves.toMatchObject({ counter: 3, mode: "mock" });
    await expect(new MockNfcVerifier(secret, true).verify({ mock: secret, counter: "3" })).resolves.toBeNull();
  });
});
