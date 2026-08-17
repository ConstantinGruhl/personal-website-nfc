"use client";

import { useEffect, useState } from "react";
import { Download, Lock, Mail, Nfc, Phone } from "@/components/icons";

type Contact = {
  displayName: string;
  phone: string | null;
  email: string | null;
  location: string | null;
  signalUri: string | null;
  whatsappUri: string | null;
  canDownloadVcard: boolean;
};

type State =
  | { status: "loading" }
  | { status: "locked" }
  | { status: "unavailable" }
  | { status: "ready"; contact: Contact };

export function ContactReveal() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/contact", {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          setState({ status: "locked" });
          return;
        }
        if (!response.ok) throw new Error("contact unavailable");
        setState({ status: "ready", contact: (await response.json()) as Contact });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({ status: "unavailable" });
      });
    return () => controller.abort();
  }, []);

  if (state.status === "loading") {
    return (
      <section className="contactCard" aria-labelledby="private-contact-title" aria-busy="true">
        <div className="iconTile"><Lock /></div>
        <div>
          <p className="eyebrow">Private contact</p>
          <h2 id="private-contact-title">Checking access…</h2>
          <p className="muted">Contact details are requested only when this browser has a valid grant.</p>
        </div>
      </section>
    );
  }

  if (state.status === "ready") {
    const { contact } = state;
    return (
      <section className="contactCard contactUnlocked" aria-labelledby="private-contact-title">
        <div className="iconTile iconTileSuccess"><Nfc /></div>
        <div className="contactBody">
          <p className="eyebrow successText">NFC access active</p>
          <h2 id="private-contact-title">Private contact details</h2>
          <div className="contactActions">
            {contact.phone ? (
              <a href={`tel:${contact.phone}`} className="contactAction"><Phone /> <span>{contact.phone}</span></a>
            ) : null}
            {contact.email ? (
              <a href={`mailto:${contact.email}`} className="contactAction"><Mail /> <span>{contact.email}</span></a>
            ) : null}
            {contact.canDownloadVcard ? (
              <a href="/api/contact/vcard" className="button buttonSecondary"><Download /> Save contact</a>
            ) : null}
          </div>
          {contact.location ? <p className="muted smallText">{contact.location}</p> : null}
        </div>
      </section>
    );
  }

  return (
    <section className="contactCard" aria-labelledby="private-contact-title">
      <div className="iconTile"><Nfc /></div>
      <div>
        <p className="eyebrow">Private contact</p>
        <h2 id="private-contact-title">Contact details stay off the public web.</h2>
        <p className="muted">
          {state.status === "locked"
            ? "Tap my NFC card to unlock a short-lived contact pass in this browser."
            : "Protected content is temporarily unavailable. Please try again later."}
        </p>
      </div>
    </section>
  );
}
