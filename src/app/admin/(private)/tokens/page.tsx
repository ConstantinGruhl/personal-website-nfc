import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { revokeTokenAction } from "./actions";
import { TokenForm } from "./token-form";
import { requireOwner } from "@/lib/auth/owner";

export default async function TokensPage() {
  await requireOwner();
  const { data } = await createServiceRoleClient().from("capability_tokens").select("id,display_prefix,label,scopes,created_at,expires_at,max_redemptions,redemption_count,last_used_at,revoked_at").order("created_at", { ascending: false });
  const tokens = data ?? [];
  return <><TokenForm /><section className="sectionBlock"><div className="sectionHeading"><div><p className="eyebrow">Capability inventory</p><h2>Issued codes</h2></div><p className="muted">Only safe display fragments are retained.</p></div><div className="dataTableWrap"><table className="dataTable"><thead><tr><th>Label</th><th>Scopes</th><th>Use</th><th>Status</th><th>Action</th></tr></thead><tbody>{tokens.map((token) => { const active = !token.revoked_at && new Date(token.expires_at) > new Date(); return <tr key={token.id}><td><strong>{token.label}</strong><br /><span className="muted">{token.display_prefix}<br />Created {new Date(token.created_at).toLocaleDateString("en")}</span></td><td><div className="scopeList">{token.scopes.map((scope: string) => <span className="scopeBadge" key={scope}>{scope}</span>)}</div></td><td>{token.redemption_count}/{token.max_redemptions ?? "∞"}<br /><span className="muted">Last {token.last_used_at ? new Date(token.last_used_at).toLocaleDateString("en") : "never"}</span></td><td><span className="statusBadge">{token.revoked_at ? "Revoked" : active ? "Active" : "Expired"}</span><br /><span className="muted">until {new Date(token.expires_at).toLocaleDateString("en")}</span></td><td>{active ? <form action={revokeTokenAction}><input type="hidden" name="id" value={token.id} /><button className="button buttonDanger buttonSmall" type="submit">Revoke</button></form> : "—"}</td></tr>; })}{!tokens.length ? <tr><td colSpan={5}>No codes created.</td></tr> : null}</tbody></table></div></section></>;
}
