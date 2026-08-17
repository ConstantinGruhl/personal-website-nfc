import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { requireOwner } from "@/lib/auth/owner";
import { setNfcTagEnabledAction } from "./tag-actions";

async function dashboardData() {
  await requireOwner();
  const db = createServiceRoleClient();
  const now = new Date().toISOString();
  const [active, expired, revoked, events, tags, sessions] = await Promise.all([
    db.from("capability_tokens").select("id", { count: "exact", head: true }).is("revoked_at", null).gt("expires_at", now),
    db.from("capability_tokens").select("id", { count: "exact", head: true }).is("revoked_at", null).lte("expires_at", now),
    db.from("capability_tokens").select("id", { count: "exact", head: true }).not("revoked_at", "is", null),
    db.from("audit_events").select("id,event_type,outcome,created_at").order("created_at", { ascending: false }).limit(8),
    db.from("nfc_tags").select("id,display_name,enabled,last_accepted_counter,last_tapped_at").order("created_at", { ascending: true }),
    db.from("access_sessions").select("id", { count: "exact", head: true }).is("revoked_at", null).gt("expires_at", now),
  ]);
  return { active: active.count ?? 0, expired: expired.count ?? 0, revoked: revoked.count ?? 0, sessions: sessions.count ?? 0, events: events.data ?? [], tags: tags.data ?? [] };
}

export default async function AdminDashboard() {
  const data = await dashboardData();
  return <><section className="statGrid" aria-label="Access overview"><div className="statCard"><strong>{data.active}</strong><span>Active codes</span></div><div className="statCard"><strong>{data.expired}</strong><span>Expired codes</span></div><div className="statCard"><strong>{data.revoked}</strong><span>Revoked codes</span></div><div className="statCard"><strong>{data.sessions}</strong><span>Active sessions</span></div></section><div className="adminGrid"><section className="adminCard"><h2>NFC tags</h2>{data.tags.length ? data.tags.map((tag) => <div className="adminListItem" key={tag.id}><p><strong>{tag.display_name}</strong><br /><span className="muted">{tag.enabled ? "Enabled" : "Disabled"} · Counter {tag.last_accepted_counter ?? "—"} · Last tap {tag.last_tapped_at ? new Date(tag.last_tapped_at).toLocaleString("en") : "—"}</span></p><form action={setNfcTagEnabledAction}><input name="id" type="hidden" value={tag.id} /><input name="enabled" type="hidden" value={tag.enabled ? "false" : "true"} /><button className={`button buttonSmall ${tag.enabled ? "buttonDanger" : "buttonSecondary"}`} type="submit">{tag.enabled ? "Disable" : "Enable"}</button></form></div>) : <p className="muted">No tags configured.</p>}</section><section className="adminCard"><h2>Recent security events</h2>{data.events.length ? <ul>{data.events.map((event) => <li key={event.id}><strong>{event.event_type}</strong> · {event.outcome}<br /><span className="muted smallText">{new Date(event.created_at).toLocaleString("en")}</span></li>)}</ul> : <p className="muted">No events recorded.</p>}</section></div></>;
}
