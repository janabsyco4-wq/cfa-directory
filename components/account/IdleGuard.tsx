"use client";

import { useEffect } from "react";

const KEY = "cfa-account-activity";
const PING_EVERY_MS = 5 * 60_000;

/**
 * Signs a member out of an open page after `idleMs` without a touch or key press, so details
 * don't stay on a shared computer's screen. Activity in any open tab counts, and keeps the
 * server's own timer fresh. Not used when the member chose "Keep me signed in".
 */
export default function IdleGuard({ idleMs }: { idleMs: number }) {
  useEffect(() => {
    let last = Date.now(), pinged = Date.now(), leaving = false;

    async function leave() {
      if (leaving) return;
      leaving = true;
      await fetch("/api/account/logout", { method: "POST" }).catch(() => undefined);
      window.location.replace("/login?reason=idle");
    }
    function check() {
      if (Date.now() - last >= idleMs) void leave();
    }
    function active() {
      const now = Date.now();
      // Coming back to a page left open too long: sign out instead of counting the touch.
      if (now - last >= idleMs) return void leave();
      if (now - last < 2_000) return;
      last = now;
      try { localStorage.setItem(KEY, String(now)); } catch { /* storage blocked */ }
      if (now - pinged > PING_EVERY_MS) {
        pinged = now;
        fetch("/api/account/session", { method: "POST" }).then((r) => { if (r.status === 401) void leave(); }, () => undefined);
      }
    }
    const onStorage = (e: StorageEvent) => { if (e.key === KEY && e.newValue) last = Math.max(last, Number(e.newValue) || 0); };

    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((ev) => window.addEventListener(ev, active, { passive: true }));
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", check);
    const tick = setInterval(check, 15_000);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, active));
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", check);
      clearInterval(tick);
    };
  }, [idleMs]);
  return null;
}
