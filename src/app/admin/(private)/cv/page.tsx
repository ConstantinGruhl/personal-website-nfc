import { getCurrentCv } from "@/lib/data/private-content";
import { CvEditor } from "./cv-editor";
import { requireOwner } from "@/lib/auth/owner";

const blank = { name: "YOUR_NAME", headline: "YOUR_PRIVATE_CV_HEADLINE", summary: "YOUR_PRIVATE_CV_SUMMARY", experience: [], education: [], skills: [], certifications: [], languages: [], projects: [] };

export default async function AdminCvPage() {
  await requireOwner();
  const cv = await getCurrentCv();
  return <CvEditor initialJson={JSON.stringify(cv ?? blank, null, 2)} />;
}
