"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/owner";
import { getServerEnv } from "@/lib/security/env";
import { assertSameOrigin } from "@/lib/security/origin";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { cvDocumentSchema } from "@/lib/validation/models";

export type CvEditorState = { status: "idle" | "saved" | "error"; message?: string };

export async function updateCvAction(_state: CvEditorState, formData: FormData): Promise<CvEditorState> {
  try {
    await Promise.all([requireOwner(), assertSameOrigin()]);
    const json = z.string().max(200_000).parse(formData.get("content"));
    const parsed = cvDocumentSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return { status: "error", message: "The CV JSON does not match the required structure." };
    const db = createServiceRoleClient();
    const { data } = await db.from("cv_documents").select("id").eq("is_current", true).limit(1).maybeSingle();
    const content = { ...parsed.data, updatedAt: new Date().toISOString() };
    if (data) await db.from("cv_documents").update({ content, updated_at: new Date().toISOString() }).eq("id", data.id);
    else await db.from("cv_documents").insert({ content, is_current: true });
    revalidatePath("/admin/cv");
    return { status: "saved", message: "CV saved." };
  } catch { return { status: "error", message: "The CV could not be saved." }; }
}

export async function uploadCvPdfAction(_state: CvEditorState, formData: FormData): Promise<CvEditorState> {
  try {
    await Promise.all([requireOwner(), assertSameOrigin()]);
    const file = formData.get("pdf");
    if (!(file instanceof File) || file.size < 5 || file.size > 10 * 1024 * 1024 || file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) return { status: "error", message: "Choose a PDF file up to 10 MB." };
    const signature = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (new TextDecoder().decode(signature) !== "%PDF-") return { status: "error", message: "The file does not have a valid PDF signature." };
    const env = getServerEnv();
    const { error } = await createServiceRoleClient().storage.from(env.CV_STORAGE_BUCKET).upload(env.CV_STORAGE_OBJECT, file, { contentType: "application/pdf", upsert: true, cacheControl: "0" });
    if (error) return { status: "error", message: "The private PDF could not be uploaded." };
    return { status: "saved", message: "Private PDF replaced." };
  } catch { return { status: "error", message: "The private PDF service is unavailable." }; }
}
