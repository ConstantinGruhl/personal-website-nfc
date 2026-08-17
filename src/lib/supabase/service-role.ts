import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/security/env";

export function createServiceRoleClient() {
  const env = getServerEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "X-Client-Info": "personal-website-nfc/server" } },
  });
}
