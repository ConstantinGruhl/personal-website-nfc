import type { PrivateContact } from "@/lib/validation/models";

function escapeVcard(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,").replace(/\r?\n/g, "\\n");
}

function foldLine(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const chunks: string[] = [];
  let current = "";
  for (const character of line) {
    if (new TextEncoder().encode(current + character).length > (chunks.length ? 74 : 75)) {
      chunks.push(current);
      current = ` ${character}`;
    } else current += character;
  }
  chunks.push(current);
  return chunks.join("\r\n");
}

export function createVcard(contact: PrivateContact): string {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVcard(contact.displayName)}`,
    `N:${escapeVcard(contact.displayName)};;;;`,
    ...(contact.phone ? [`TEL;TYPE=CELL,VOICE:${escapeVcard(contact.phone)}`] : []),
    ...(contact.email ? [`EMAIL;TYPE=INTERNET,WORK:${escapeVcard(contact.email)}`] : []),
    ...(contact.location ? [`ADR;TYPE=WORK:;;;${escapeVcard(contact.location)};;;`] : []),
    ...(contact.signalUri ? [`URL;TYPE=Signal:${escapeVcard(contact.signalUri)}`] : []),
    ...(contact.whatsappUri ? [`URL;TYPE=WhatsApp:${escapeVcard(contact.whatsappUri)}`] : []),
    `REV:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    "END:VCARD",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

export function safeVcardFilename(name: string): string {
  const safe = name.normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `${safe || "contact"}.vcf`;
}
