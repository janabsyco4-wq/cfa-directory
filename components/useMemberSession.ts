"use client";

import { useState, useSyncExternalStore } from "react";
import { PORTAL_HINT } from "@/lib/portalConfig";

// Public pages are the same saved page for everyone, so the header learns that a member is signed
// in from a small marker cookie. It opens nothing: the real session is a cookie scripts cannot read.

const CHANGED = "cfa:member-session";

const read = () => document.cookie.split("; ").includes(`${PORTAL_HINT}=1`);

function subscribe(update: () => void) {
  const events = [CHANGED, "focus", "pageshow"];
  events.forEach((e) => window.addEventListener(e, update));
  return () => events.forEach((e) => window.removeEventListener(e, update));
}

export const useSignedIn = () => useSyncExternalStore(subscribe, read, () => false);

/** The server showed the login form, so any marker left from an ended session is out of date. */
export function clearSignedInMarker() {
  document.cookie = `${PORTAL_HINT}=; path=/; max-age=0`;
  window.dispatchEvent(new Event(CHANGED));
}

export function useLogout() {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await fetch("/api/account/logout", { method: "POST" }).catch(() => undefined);
    // A full page load, so nothing of this account stays in memory for the next person.
    window.location.replace("/login");
  }
  return { logout, busy };
}
