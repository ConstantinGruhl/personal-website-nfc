import Link from "next/link";
import { requireOwner } from "@/lib/auth/owner";
import { ownerLogoutAction } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireOwner();
  return <div className="adminShell"><header className="adminHeader"><div><p className="eyebrow">Owner console</p><h1>Private profile</h1></div><form action={ownerLogoutAction}><button className="button buttonSmall" type="submit">Sign out</button></form></header><nav className="adminNav" aria-label="Administration"><Link href="/admin">Overview</Link><Link href="/admin/tokens">Access codes</Link><Link href="/admin/profile">Contact</Link><Link href="/admin/cv">CV</Link></nav>{children}</div>;
}
