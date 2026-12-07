"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Tagged links like /?ref=netic tell us which application a visit came from.
// Vercel's Hobby plan drops query strings and custom events, so the tag is
// folded into the page path instead: a visitor who arrives with ?ref=netic and
// opens the Central page shows up in the dashboard as /ref/netic/work/central.
// The tag sticks for the rest of the browser tab's session.
const STORAGE_KEY = "site-ref";

function cleanRef(raw: string | null): string | null {
  if (!raw) return null;
  const ref = raw.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  return ref || null;
}

function currentRef(url: URL): string | null {
  const fromUrl = cleanRef(url.searchParams.get("ref"));
  try {
    if (fromUrl) {
      sessionStorage.setItem(STORAGE_KEY, fromUrl);
      return fromUrl;
    }
    return cleanRef(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return fromUrl;
  }
}

function tagWithRef(event: BeforeSendEvent): BeforeSendEvent {
  try {
    const url = new URL(event.url);
    const ref = currentRef(url);
    url.searchParams.delete("ref");
    if (ref) {
      url.pathname = `/ref/${ref}${url.pathname === "/" ? "" : url.pathname}`;
    }
    return { ...event, url: url.toString() };
  } catch {
    return event;
  }
}

export default function SiteAnalytics() {
  return <Analytics beforeSend={tagWithRef} />;
}
