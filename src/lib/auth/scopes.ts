import { z } from "zod";

export const capabilityScopes = [
  "contact:read",
  "contact:vcard",
  "cv:read",
  "cv:download",
] as const;

export const capabilityScopeSchema = z.enum(capabilityScopes);
export type CapabilityScope = z.infer<typeof capabilityScopeSchema>;

export const tokenCreatableScopes = capabilityScopes;

export function isCapabilityScope(value: string): value is CapabilityScope {
  return capabilityScopeSchema.safeParse(value).success;
}
