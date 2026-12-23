"use client";

import { useState } from "react";
import { ArrowLeft, Loader2, LogOut } from "lucide-react";

async function signOut(all: boolean) {
  const res = await fetch("/api/account/logout", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all }),
  });
  if (!res.ok) throw new Error();
  window.location.replace("/login");
}

/** Leaves the "choose your password" page. The office password still works for the next sign-in. */
export function BackToLogin() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className="mb-5">
      <button type="button" disabled={busy}
        onClick={() => { setBusy(true); setFailed(false); signOut(false).catch(() => { setBusy(false); setFailed(true); }); }}
        className="-ml-2 inline-flex items-center gap-2 rounded-lg px-2 min-h-11 text-sm font-semibold text-forest hover:text-forest-deep">
        {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <ArrowLeft size={17} aria-hidden />} Back to login
      </button>
      {failed && <p role="alert" className="text-sm font-semibold text-red-700">Could not reach the server. Please try again.</p>}
    </div>
  );
}

export function SignOutEverywhere() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <section className="mt-5 max-w-md rounded-2xl border border-line bg-white p-5 sm:p-7">
      <h2 className="font-extrabold text-ink">Lost a phone, or used a shared computer?</h2>
      <p className="mt-1.5 text-sm text-muted">Logs you out on every phone and computer, including this one. Your password stays the same.</p>
      <button type="button" disabled={busy} className="btn btn-outline mt-4 !min-h-11"
        onClick={() => { setBusy(true); setFailed(false); signOut(true).catch(() => { setBusy(false); setFailed(true); }); }}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <LogOut size={16} aria-hidden />} Logout everywhere
      </button>
      {failed && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">Could not log out everywhere. Please try again.</p>}
    </section>
  );
}
