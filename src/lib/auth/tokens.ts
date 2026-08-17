import { capabilityTokenDigest } from "@/lib/security/crypto";
import type { CapabilityScope } from "@/lib/auth/scopes";

export type TokenPersistenceInput = {
  label: string;
  notes: string | null;
  scopes: readonly CapabilityScope[];
  expiresAt: string;
  maxRedemptions: number | null;
};

export function capabilityTokenRecord(rawToken: string, pepper: string, input: TokenPersistenceInput) {
  const compact = rawToken.replaceAll("-", "");
  return {
    digest: capabilityTokenDigest(rawToken, pepper),
    display_prefix: `${rawToken.slice(0, 12)}…${compact.slice(-4)}`,
    label: input.label,
    notes: input.notes,
    scopes: [...input.scopes],
    expires_at: input.expiresAt,
    max_redemptions: input.maxRedemptions,
  };
}
