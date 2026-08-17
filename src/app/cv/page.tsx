import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Lock } from "@/components/icons";
import { CvDocument } from "@/components/cv-document";
import { requireCapability } from "@/lib/auth/capabilities";
import { getCurrentCv } from "@/lib/data/private-content";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Private CV", robots: { index: false, follow: false, nocache: true } };

function LockedCv({ unavailable = false }: { unavailable?: boolean }) {
  return <div className="protectedShell"><section className="panel"><div className="lockedIcon">{unavailable ? <FileText /> : <Lock />}</div><p className="eyebrow">Private CV</p><h1>{unavailable ? "Temporarily unavailable." : "A private professional view."}</h1><p className="panelIntro">{unavailable ? "Protected content is temporarily unavailable. Please try again later." : "This page contains non-public professional information. Enter the application code you received to continue."}</p><div className="inlineLinks">{!unavailable ? <Link className="button buttonSecondary" href="/unlock">Enter access code</Link> : null}<Link href="/">Return home</Link></div></section></div>;
}

export default async function CvPage() {
  const access = await requireCapability("cv:read");
  if (access.status !== "granted") return <LockedCv unavailable={access.status === "unavailable"} />;
  let cv;
  let canDownload = false;
  try {
    const result = await Promise.all([getCurrentCv(), requireCapability("cv:download")]);
    cv = result[0];
    canDownload = result[1].status === "granted";
  } catch { cv = null; }
  if (!cv) return <LockedCv unavailable />;
  return <CvDocument cv={cv} canDownload={canDownload} />;
}
