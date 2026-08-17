"use client";

import { useActionState, useState } from "react";
import { Copy } from "@/components/icons";
import { createTokenAction, type CreateTokenState } from "./actions";

export function TokenForm() {
  const [state, action, pending] = useActionState(createTokenAction, { status: "idle" } as CreateTokenState);
  const [copied, setCopied] = useState(false);
  return <section className="adminCard"><h2>Create access code</h2><form action={action} className="formStack"><div className="field"><label htmlFor="token-label">Label</label><input id="token-label" name="label" maxLength={120} required placeholder="Application — organization" /></div><div className="field"><label htmlFor="token-notes">Notes (optional)</label><textarea id="token-notes" name="notes" maxLength={1000} /></div><fieldset className="field"><legend className="fieldLabel">Scopes</legend><div className="checkboxGrid">{["cv:read", "cv:download", "contact:read", "contact:vcard"].map((scope) => <label className="checkboxLabel" key={scope}><input type="checkbox" name="scopes" value={scope} defaultChecked={scope.startsWith("cv:")} />{scope}</label>)}</div></fieldset><div className="field"><label htmlFor="token-expiry">Expires</label><input id="token-expiry" name="expires" type="date" required /></div><div className="field"><label htmlFor="token-max">Maximum redemptions (optional)</label><input id="token-max" name="maxRedemptions" type="number" min="1" max="10000" inputMode="numeric" /></div><button className="button buttonSecondary" type="submit" disabled={pending}>{pending ? "Creating…" : "Create code"}</button></form><div aria-live="polite">{state.message ? <p className={state.status === "created" ? "formMessage successMessage" : "formMessage"}>{state.message}</p> : null}{state.rawToken ? <><div className="rawToken">{state.rawToken}</div><button type="button" className="button buttonSmall" onClick={async () => { await navigator.clipboard.writeText(state.rawToken!); setCopied(true); }}><Copy />{copied ? "Copied" : "Copy code"}</button></> : null}</div></section>;
}
