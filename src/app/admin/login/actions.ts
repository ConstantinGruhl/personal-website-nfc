"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/security/origin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginState = { message?: string };

export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await assertSameOrigin();
    const parsed = z.object({ email: z.email().max(254), password: z.string().min(1).max(1024) }).safeParse({ email: formData.get("email"), password: formData.get("password") });
    if (!parsed.success) return { message: "Sign-in failed." };
    const { error } = await (await createSupabaseServerClient()).auth.signInWithPassword(parsed.data);
    if (error) return { message: "Sign-in failed." };
  } catch { return { message: "Owner authentication is temporarily unavailable." }; }
  redirect("/admin");
}

export async function ownerLogoutAction() {
  await assertSameOrigin();
  await (await createSupabaseServerClient()).auth.signOut();
  redirect("/admin/login");
}
