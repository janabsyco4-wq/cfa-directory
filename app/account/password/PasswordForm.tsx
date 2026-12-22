"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

type PasswordCredentialCtor = new (data: { id: string; password: string }) => Credential;

const field = "w-full min-h-12 rounded-lg border border-line bg-white px-3.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-forest/25 focus:border-forest";

export default function PasswordForm({ login, first }: { login: string; first: boolean }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (next !== again) return setError("The two new passwords are not the same.");
    setBusy(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      const Ctor = (window as unknown as { PasswordCredential?: PasswordCredentialCtor }).PasswordCredential;
      if (Ctor && navigator.credentials?.store) {
        await Promise.race([navigator.credentials.store(new Ctor({ id: login, password: next })).catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
      }
      router.replace("/account");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your internet and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <input type="text" name="username" autoComplete="username" value={login} readOnly hidden />
      <div>
        <label htmlFor="current" className="block text-sm font-semibold text-ink mb-1.5">{first ? "Password from the Chamber office" : "Current password"}</label>
        <input id="current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required className={field} />
      </div>
      <div>
        <label htmlFor="next" className="block text-sm font-semibold text-ink mb-1.5">New password</label>
        <input id="next" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} className={field} />
        <p className="mt-1 text-xs text-muted">At least 8 characters, with letters and numbers.</p>
      </div>
      <div>
        <label htmlFor="again" className="block text-sm font-semibold text-ink mb-1.5">New password again</label>
        <input id="again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required minLength={8} className={field} />
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full justify-center !min-h-12">
        {busy && <Loader2 size={17} className="animate-spin" aria-hidden />} {busy ? "Saving..." : "Save password"}
      </button>
    </form>
  );
}
