import type { Metadata } from "next";
import { Lock } from "@/components/icons";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Owner sign in", robots: { index: false, follow: false, nocache: true } };

export default function AdminLoginPage() {
  return <div className="protectedShell"><section className="panel"><div className="lockedIcon"><Lock /></div><p className="eyebrow">Owner area</p><h1>Private administration.</h1><p className="panelIntro">This area uses the single, manually created Supabase owner account. There is no public signup.</p><LoginForm /></section></div>;
}
