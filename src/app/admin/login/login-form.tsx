"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {} as LoginState);
  return <form action={action} className="formStack"><div className="field"><label htmlFor="owner-email">Owner email</label><input id="owner-email" name="email" type="email" autoComplete="username" required /></div><div className="field"><label htmlFor="owner-password">Password</label><input id="owner-password" name="password" type="password" autoComplete="current-password" required /></div><div aria-live="polite">{state.message ? <p className="formMessage">{state.message}</p> : null}</div><button className="button buttonSecondary" disabled={pending} type="submit">{pending ? "Signing in…" : "Sign in"}</button></form>;
}
