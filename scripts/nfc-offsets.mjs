import process from "node:process";

const index = process.argv.indexOf("--url");
const base = index >= 0 ? process.argv[index + 1] : undefined;
if (!base) {
  console.error("Usage: npm run nfc:offsets -- --url https://example.com/nfc");
  process.exitCode = 1;
} else {
  const template = `${base}?picc_data=${"0".repeat(32)}&enc=${"0".repeat(32)}&cmac=${"0".repeat(16)}`;
  const picc = template.indexOf("0".repeat(32));
  const enc = template.indexOf("0".repeat(32), picc + 32);
  const mac = template.lastIndexOf("0".repeat(16));
  console.log(JSON.stringify({
    urlTemplate: template,
    urlByteOffsets: { PICCENCDataOffset: picc, SDMENCFileDataOffset: enc, SDMMACInputOffset: enc, SDMMACOffset: mac },
    note: "These are URL-string offsets. Add the NDEF file payload/header offset reported by the provisioning tool; verify final GetFileSettings values against the encoded NDEF file.",
  }, null, 2));
}
