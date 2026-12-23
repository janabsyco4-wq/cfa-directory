"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { clearSignedInMarker } from "@/components/useMemberSession";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

type PasswordCredentialCtor = new (data: { id: string; password: string }) => Credential;

/** Lets the browser's password manager offer to save the login (the sign-in has no page submit). */
async function offerToSave(id: string, password: string) {
  const Ctor = (window as unknown as { PasswordCredential?: PasswordCredentialCtor }).PasswordCredential;
  if (!Ctor || !navigator.credentials?.store) return;
  try {
    await Promise.race([navigator.credentials.store(new Ctor({ id, password })), new Promise((r) => setTimeout(r, 1500))]);
  } catch {
    // Saving is only a convenience.
  }
}

const field = "w-full min-h-12 rounded-lg border border-line bg-white px-3.5 text-base text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-forest/25 focus:border-forest";

export default function LoginForm() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(clearSignedInMarker, []);

  // Coming back with the phone's Back button can show this page as it was left: "Signing in...".
  useEffect(() => {
    const on = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(false); setPassword(""); setShow(false); } };
    window.addEventListener("pageshow", on);
    return () => window.removeEventListener("pageshow", on);
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password, keep }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      if (!json.mustChangePassword) await offerToSave(login, password);
      window.location.href = json.mustChangePassword ? "/account/password" : "/account";
    } catch {
      setError("Could not reach the server. Check your internet and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="login" className="block text-sm font-semibold text-ink mb-1.5">Membership number</label>
        <input id="login" name="username" autoComplete="username" autoCapitalize="characters" spellCheck={false}
          value={login} onChange={(e) => setLogin(e.target.value)} placeholder="e.g. EMCN 0092 CFAP 1052" required className={field} />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-semibold text-ink mb-1.5">Password</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} required className={`${field} pr-12`} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-muted hover:text-ink">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
      <label className="flex items-start gap-3 py-1 cursor-pointer">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="mt-0.5 w-5 h-5 shrink-0 accent-forest" />
        <span className="text-sm text-ink"><span className="font-semibold">Keep me signed in</span>
          <span className="block text-xs text-muted">Only on your own phone or computer.</span></span>
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full justify-center !min-h-12">
        {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <LogIn size={17} aria-hidden />}
        {busy ? "Signing in..." : "Sign in"}
      </button>
      <p className="text-xs text-muted">
        Forgot your password or have no login yet? Contact the Chamber office and they will give you a new one.
      </p>
      <p className="text-sm text-ink">
        Not a member yet? <Link href="/join" className="font-semibold text-forest hover:text-forest-deep">Become a member</Link>
      </p>
      <p className="pt-2 border-t border-line text-xs text-muted">
        Chamber staff: <Link href="/admin/login" className="font-semibold text-forest hover:text-forest-deep">admin login</Link>
      </p>
    </form>
  );
}
