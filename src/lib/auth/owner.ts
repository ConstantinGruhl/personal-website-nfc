import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getServerEnv } from "@/lib/security/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getOwner = cache(async () => {
  const env = getServerEnv();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.id !== env.ADMIN_USER_ID) return null;
  return data.user;
});

export async function requireOwner() {
  const owner = await getOwner();
  if (!owner) redirect("/admin/login");
  return owner;
}
