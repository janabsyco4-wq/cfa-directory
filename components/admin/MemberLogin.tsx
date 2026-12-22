"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Loader2, Power } from "lucide-react";
import { Feedback, Panel, primaryBtn, secondaryBtn } from "@/components/admin/FormField";

interface LoginStatus {
  exists: boolean;
  login?: string;
  disabled?: boolean;
  mustChangePassword?: boolean;
  lastLoginAt?: string | null;
  password?: string;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });

/**
 * The member's portal login. The admin gives out a password (shown here once); the member signs
 * in at /login with their membership number and must choose their own password.
 */
export default function MemberLogin({ memberId, membershipNo, name }: { memberId: string; membershipNo: string; name: string }) {
  const [status, setStatus] = useState<LoginStatus | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/members/${memberId}/login`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json) => { if (!cancelled) setStatus(json); })
      .catch(() => { if (!cancelled) setError("Could not load the login. Refresh to try again."); });
    return () => { cancelled = true; };
  }, [memberId]);

  async function act(action: "reset" | "disable" | "enable") {
    if (action === "reset" && status?.exists && !window.confirm(`Give ${name} a new password? The old one will stop working.`)) return;
    setBusy(action); setError(""); setCopied(false);
    try {
      const res = await fetch(`/api/admin/members/${memberId}/login`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setError(json.error ?? "Something went wrong. Please try again.");
      setStatus(json);
      setPassword(json.password ?? "");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy("");
    }
  }

  const shareText = `CFA Pakistan member login\nWebsite: ${typeof window === "undefined" ? "" : window.location.origin}/login\nMembership number: ${membershipNo}\nPassword: ${password}\nPlease choose your own password after signing in.`;

  return (
    <Panel title="Member login" description="Lets the member sign in on the website with their membership number, to see their card, certificate, notifications and messages.">
      {!status ? (
        error ? <Feedback error={error} /> : <div className="flex items-center gap-2 text-gray-500 text-sm"><Loader2 size={15} className="animate-spin" /> Loading...</div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-gray-300">
            {!status.exists ? "No login yet."
              : status.disabled ? "Login is turned off. The member cannot sign in."
              : status.mustChangePassword ? "Login is ready. The member has not chosen their own password yet."
              : "The member has their own password."}
            {status.exists && status.lastLoginAt ? <span className="text-gray-500"> Last signed in {day(status.lastLoginAt)}.</span> : null}
          </p>

          {password && (
            <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4">
              <p className="text-green-300 text-xs font-semibold uppercase tracking-wider">Give these to the member</p>
              <p className="mt-2 text-sm text-gray-300">Membership number: <span className="font-mono text-white">{membershipNo}</span></p>
              <p className="text-sm text-gray-300">Password: <span className="font-mono text-lg text-white tracking-wider">{password}</span></p>
              <p className="mt-1 text-xs text-gray-400">Shown only now. The member will choose their own password after signing in.</p>
              <button type="button" className={`${secondaryBtn} mt-3 !min-h-10`}
                onClick={() => navigator.clipboard.writeText(shareText).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy for WhatsApp"}
              </button>
            </div>
          )}

          <Feedback error={error} />

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => act("reset")} disabled={!!busy} className={primaryBtn}>
              {busy === "reset" ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
              {status.exists ? "Give a new password" : "Create login"}
            </button>
            {status.exists && (
              <button type="button" onClick={() => act(status.disabled ? "enable" : "disable")} disabled={!!busy} className={secondaryBtn}>
                {busy === "disable" || busy === "enable" ? <Loader2 size={16} className="animate-spin" /> : <Power size={16} />}
                {status.disabled ? "Turn login on" : "Turn login off"}
              </button>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}
