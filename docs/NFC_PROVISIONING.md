# NTAG 424 DNA provisioning

## Status and source baseline

Production target: NXP NTAG 424 DNA, NFC Forum Type 4 Tag, Secure Dynamic Messaging (SDM/SUN). The implementation was checked against NXP AN12196, *NTAG 424 DNA and NTAG 424 DNA TagTamper features and hints*, revision 2.0, 4 March 2025, especially session-key generation and table 5’s encrypted PICC/encrypted file data/truncated MAC example. Also consult the NT4H2421Gx data sheet revision shown on NXP’s product page before provisioning.

Official sources:

- https://www.nxp.com/docs/en/application-note/AN12196.pdf
- https://www.nxp.com/docs/en/data-sheet/NT4H2421Gx.pdf
- https://www.nxp.com/products/rfid-nfc/nfc-hf/ntag-for-tags-and-labels/ntag-424-dna-424-dna-tagtamper-advanced-security-and-privacy-for-trusted-iot-applications:NTAG424DNA

This repository verifies NXP’s published vectors in unit tests. It has not provisioned or tapped the owner’s physical card. Phase B is complete only after the final hardware checklist passes on real iOS and Android devices.

## Exact software profile

The verifier accepts exactly:

```text
https://YOUR_DOMAIN/nfc?picc_data=00000000000000000000000000000000&enc=00000000000000000000000000000000&cmac=0000000000000000
```

Placeholders are ASCII uppercase hexadecimal:

- `picc_data`: 16 encrypted bytes (32 characters) containing PICCDataTag, seven-byte UID, and three-byte little-endian SDM read counter.
- `enc`: 16 bytes of SDM encrypted file data (32 characters). It may hold an inert block; the application does not expose/decrypt content from it.
- `cmac`: eight-byte NXP-truncated SDM MAC (16 characters).

Configure encrypted PICCData with UID and counter mirrored. `SDMMACInputOffset` must equal the first character of the `enc` placeholder. `SDMMACOffset` must equal the first character of the `cmac` placeholder. Therefore the authenticated dynamic bytes are exactly:

```text
<32 ASCII characters from enc>&cmac=
```

This matches AN12196 table 5. The software does not accept alternate offset profiles, plaintext UID/counter mapping, different parameter names, reordered parameters, lowercase placeholder output, or a static identifier URL.

## Offsets

Offsets stored in tag file settings are offsets in the encoded NDEF file, not ordinary browser URL character indexes. URI Identifier Code compression and NDEF record headers change the absolute values. Generate URL-relative positions for the final production domain:

```bash
npm run nfc:offsets -- --url https://YOUR_DOMAIN/nfc
```

For the illustrative URL `https://example.com/nfc`, URL-string offsets are:

| Setting | URL offset |
|---|---:|
| PICCENCDataOffset | 34 |
| SDMENCFileDataOffset | 71 |
| SDMMACInputOffset | 71 |
| SDMMACOffset | 109 |
| SDMENCFileDataLength | 16 bytes (represented by 32 hex characters) |

Do **not** write these example numbers blindly. Encode the final NDEF URI using the selected provisioning tool, obtain the exact NDEF file byte layout, add/translate its header and URI prefix position, configure offsets in three-byte little-endian form as required by `ChangeFileSettings`, then read back `GetFileSettings`. Confirm that each offset points to the first placeholder character in raw file bytes. Changing the domain/path later requires reprovisioning offsets.

## Cryptographic mapping

1. AES-128 decrypt `picc_data` with `SDMMetaReadKey` using the NTAG PICCData block operation described by NXP (one AES block; implemented as no-padding ECB/block decrypt).
2. Require PICCDataTag `C7`, extract seven-byte UID and three-byte little-endian counter, and compare the UID to `NFC_TAG_IDENTIFIER`.
3. Build `SV2 = 3CC3 0001 0080 || UID || SDMReadCtr` and compute AES-CMAC under `SDMFileReadKey` to obtain `KSesSDMFileReadMAC`.
4. Compute AES-CMAC over the exact ASCII `enc` value plus `&cmac=`.
5. Apply NXP `MACt`: bytes 1,3,5,7,9,11,13,15 from the full 16-byte CMAC, then compare in constant time.
6. Lock the database tag row, require enabled state and `new counter > stored counter`, advance it atomically, and grant only `contact:read` and `contact:vcard` for the configured short lifetime.

`@noble/ciphers` supplies audited AES block and CMAC primitives. The unit suite contains NXP’s `Kses` example and complete table 5 values (`FD91…`, `CEE9…`, `ECC1…`).

## Environment

```env
NFC_MODE=ntag424
NFC_SDM_META_READ_KEY=32_HEX_CHARACTERS
NFC_SDM_FILE_READ_KEY=32_HEX_CHARACTERS
NFC_TAG_IDENTIFIER=14_HEX_CHARACTERS
NFC_GRANT_TTL_SECONDS=900
```

Use distinct, randomly generated production AES keys. Do not use NXP example/default zero keys, reuse the application peppers, commit keys, store them in public/tag metadata, or prefix them `NEXT_PUBLIC_`.

## Phase A: mock

Set `NFC_MODE=mock` and a random 32+ character `NFC_MOCK_SECRET`. Seed the local mock tag and open `/nfc?mock=...&counter=1`, increasing the counter each attempt. This query contains a development secret and may enter local history/logs; use it only on a local disposable environment. The verifier explicitly rejects mock mode in production.

## Phase B: provision and test

1. Buy a genuine NTAG 424 DNA from a trusted source and record its seven-byte UID privately.
2. Authenticate using the current NXP-recommended tooling/workflow; change every applicable factory key and retain an offline recovery record.
3. Write the final NDEF URI template and configure SDM for encrypted PICCData, encrypted file block, and MAC using the exact profile/offsets above.
4. Select distinct access keys for SDM Meta Read and SDM File Read; configure access rights consistent with AN12196. Do not enable an aggressive on-tag read-counter limit without accepting its denial-of-service risk.
5. Read back file settings and raw NDEF bytes. Confirm offsets byte-for-byte.
6. Insert/update `nfc_tags.tag_identifier` with the UID and enable it. Set the Vercel variables, then redeploy.
7. Tap on current Android and iPhone models. Verify the clean `/` redirect, contact-only grant, vCard import, and that `/cv` remains locked.
8. Replay the captured URL and confirm no new grant. Then perform a new physical tap and confirm its higher counter succeeds.
9. Test concurrent requests with one captured message; only one transaction may advance the counter.
10. Document card/tool/firmware versions and preserve a redacted provisioning record.

## Rotation and loss

Disable a lost tag immediately: `update nfc_tags set enabled=false where id=...`. Authorization checks enabled status live, invalidating its derived grants. For key rotation, disable the tag, change tag keys through authenticated secure messaging, update Vercel secrets, reset the stored counter only during the controlled cutover after confirming the physical card’s counter, redeploy, and rerun the entire test checklist. Never overlap old and new key acceptance.
