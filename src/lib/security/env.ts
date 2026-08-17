import "server-only";
import { z } from "zod";

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
});

const secretSchema = publicSchema.extend({
  SUPABASE_SECRET_KEY: z.string().min(20),
  ADMIN_USER_ID: z.uuid(),
  TOKEN_PEPPER: z.string().min(32),
  SESSION_PEPPER: z.string().min(32),
  RATE_LIMIT_SECRET: z.string().min(32),
  ACCESS_SESSION_TTL_SECONDS: z.coerce.number().int().min(900).max(31_536_000).default(2_592_000),
  NFC_GRANT_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900),
  RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(60).max(86_400).default(600),
  RATE_LIMIT_MAX_FAILURES: z.coerce.number().int().min(1).max(100).default(5),
  RATE_LIMIT_COOLDOWN_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900),
  CV_STORAGE_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9-]{1,62}$/).default("private-cv"),
  CV_STORAGE_OBJECT: z.string().regex(/^[a-zA-Z0-9._/-]{1,255}$/).default("cv.pdf"),
});

const nfcSchema = z.discriminatedUnion("NFC_MODE", [
  z.object({ NFC_MODE: z.literal("disabled") }),
  z.object({ NFC_MODE: z.literal("mock"), NFC_MOCK_SECRET: z.string().min(32) }),
  z.object({
    NFC_MODE: z.literal("ntag424"),
    NFC_SDM_META_READ_KEY: z.string().regex(/^[0-9A-Fa-f]{32}$/),
    NFC_SDM_FILE_READ_KEY: z.string().regex(/^[0-9A-Fa-f]{32}$/),
    NFC_TAG_IDENTIFIER: z.string().regex(/^[0-9A-Fa-f]{14}$/),
  }),
]);

export class ServerConfigurationError extends Error {
  constructor(area: string, issues: readonly { path: PropertyKey[] }[]) {
    const names = issues.map((issue) => issue.path.join(".")).filter(Boolean).join(", ");
    super(`Invalid ${area} configuration${names ? `: ${names}` : ""}`);
    this.name = "ServerConfigurationError";
  }
}

export function getPublicServerEnv() {
  const result = publicSchema.safeParse(process.env);
  if (!result.success) throw new ServerConfigurationError("Supabase public", result.error.issues);
  return result.data;
}

export function getServerEnv() {
  // Accept the legacy variable temporarily so existing local deployments do not
  // break, while preferring Supabase's current sb_secret_ credential.
  const result = secretSchema.safeParse({
    ...process.env,
    SUPABASE_SECRET_KEY:
      process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  if (!result.success) throw new ServerConfigurationError("server", result.error.issues);
  return result.data;
}

export function getNfcEnv() {
  const rawMode = process.env.NFC_MODE ?? (process.env.NODE_ENV === "production" ? "disabled" : "mock");
  const result = nfcSchema.safeParse({ ...process.env, NFC_MODE: rawMode });
  if (!result.success) throw new ServerConfigurationError("NFC", result.error.issues);
  if (result.data.NFC_MODE === "mock" && process.env.NODE_ENV === "production") {
    throw new ServerConfigurationError("NFC", [{ path: ["NFC_MODE"] }]);
  }
  return result.data;
}
