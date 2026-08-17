import Link from "next/link";

export default function NotFound() {
  return <div className="shell statePage"><p className="eyebrow">404</p><h1>That page is not here.</h1><p className="muted">The address may have changed, or the link may be incomplete.</p><Link className="button" href="/">Return home</Link></div>;
}
