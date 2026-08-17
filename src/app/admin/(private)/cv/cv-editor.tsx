"use client";

import { useActionState } from "react";
import { updateCvAction, uploadCvPdfAction, type CvEditorState } from "./actions";

const initial: CvEditorState = { status: "idle" };

export function CvEditor({ initialJson }: { initialJson: string }) {
  const [saveState, saveAction, saving] = useActionState(updateCvAction, initial);
  const [pdfState, pdfAction, uploading] = useActionState(uploadCvPdfAction, initial);
  return <div className="adminGrid"><section className="adminCard"><h2>Structured CV</h2><p className="muted">Edit validated JSON. Raw HTML is not supported or rendered.</p><form action={saveAction} className="formStack"><div className="field"><label htmlFor="cv-json">CV JSON</label><textarea id="cv-json" name="content" className="codeEditor" defaultValue={initialJson} rows={32} spellCheck={false} required /></div><div aria-live="polite">{saveState.message ? <p className={saveState.status === "saved" ? "formMessage successMessage" : "formMessage"}>{saveState.message}</p> : null}</div><button className="button buttonSecondary" type="submit" disabled={saving}>{saving ? "Validating…" : "Validate and save"}</button></form></section><section className="adminCard"><h2>Private CV PDF</h2><p className="muted">PDF only, maximum 10 MB. The object remains in the private Storage bucket and is streamed through a scoped API.</p><form action={pdfAction} className="formStack"><div className="field"><label htmlFor="cv-pdf">Replacement PDF</label><input id="cv-pdf" name="pdf" type="file" accept="application/pdf,.pdf" required /></div><div aria-live="polite">{pdfState.message ? <p className={pdfState.status === "saved" ? "formMessage successMessage" : "formMessage"}>{pdfState.message}</p> : null}</div><button className="button buttonSecondary" type="submit" disabled={uploading}>{uploading ? "Uploading…" : "Upload private PDF"}</button></form></section></div>;
}
