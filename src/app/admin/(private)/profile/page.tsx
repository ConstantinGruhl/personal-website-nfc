import { getPrivateContact } from "@/lib/data/private-content";
import { updateContactAction } from "./actions";
import { requireOwner } from "@/lib/auth/owner";

export default async function ProfilePage() {
  await requireOwner();
  const contact = await getPrivateContact();
  return <section className="adminCard"><p className="eyebrow">Protected data</p><h2>Private contact</h2><p className="muted">These fields are retrieved only after a valid <code>contact:read</code> grant. Leave optional fields empty rather than inserting public placeholders in production.</p><form action={updateContactAction} className="formStack"><div className="field"><label htmlFor="display-name">Display name</label><input id="display-name" name="displayName" defaultValue={contact?.displayName ?? ""} required /></div><div className="field"><label htmlFor="private-phone">Phone</label><input id="private-phone" name="phone" type="tel" defaultValue={contact?.phone ?? ""} /></div><div className="field"><label htmlFor="private-email">Email</label><input id="private-email" name="email" type="email" defaultValue={contact?.email ?? ""} /></div><div className="field"><label htmlFor="private-location">Location</label><input id="private-location" name="location" defaultValue={contact?.location ?? ""} /></div><div className="field"><label htmlFor="signal-uri">Signal URI</label><input id="signal-uri" name="signalUri" type="url" defaultValue={contact?.signalUri ?? ""} /></div><div className="field"><label htmlFor="whatsapp-uri">WhatsApp URI</label><input id="whatsapp-uri" name="whatsappUri" type="url" defaultValue={contact?.whatsappUri ?? ""} /></div><button className="button buttonSecondary" type="submit">Save contact</button></form></section>;
}
