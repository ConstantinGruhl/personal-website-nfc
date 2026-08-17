"use client";

import { useActionState } from "react";
import { unlockAction, type UnlockState } from "./actions";

const initialState: UnlockState = { status: "idle" };

export function UnlockForm() {
  const [state, action, pending] = useActionState(unlockAction, initialState);
  return (
    <form action={action} className="formStack">
      <div className="field">
        <label htmlFor="access-code">Enter access code</label>
        <input id="access-code" className="tokenInput" name="code" type="text" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck="false" enterKeyHint="go" maxLength={128} required aria-describedby="code-help code-status" placeholder="CV-XXXX-XXXX-XXXX-…" />
        <span id="code-help" className="fieldHint">Spaces and hyphens are normalized. Your code is exchanged by POST and never placed in the URL.</span>
      </div>
      <div id="code-status" aria-live="polite">
        {state.message ? <p className="formMessage">{state.message}</p> : null}
      </div>
      <button className="button buttonSecondary" type="submit" disabled={pending}>{pending ? "Checking securely…" : "Unlock private CV"}</button>
    </form>
  );
}
