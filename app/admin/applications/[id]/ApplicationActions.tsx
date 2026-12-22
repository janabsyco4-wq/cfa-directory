"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RotateCcw, UserPlus, UserRound, XCircle } from "lucide-react";
import { Feedback, inputCls, primaryBtn, secondaryBtn } from "@/components/admin/FormField";

/** Approve (by adding the member), reject with a note, or put back to waiting. */
export default function ApplicationActions({ id, status, note, memberId }: { id: string; status: string; note: string; memberId?: string }) {
  const router = useRouter();
  const [text, setText] = useState(note);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function update(next?: "rejected" | "new") {
    if (next === "rejected" && !window.confirm("Reject this application?")) return;
    setBusy(next ?? "note"); setError("");
    const res = await fetch(`/api/admin/applications/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next, note: text }),
    }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    setBusy("");
    if (!res?.ok) return setError(json?.error ?? "Could not save. Please try again.");
    router.refresh();
  }

  if (status === "approved") {
    return memberId ? (
      <Link href={`/admin/members/${memberId}/edit`} className={`${secondaryBtn} mt-4`}><UserRound size={16} /> Open the member</Link>
    ) : null;
  }

  return (
    <div className="mt-4 space-y-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={1000} className={inputCls}
        placeholder="Office note (only admins see it), e.g. payment checked with bank, called on 2 Jan" />
      <Feedback error={error} />
      <div className="flex flex-wrap gap-2">
        {status === "new" && (
          <Link href={`/admin/members/new?application=${id}`} className={primaryBtn}><UserPlus size={16} /> Approve &amp; add member</Link>
        )}
        <button type="button" onClick={() => update()} disabled={!!busy} className={secondaryBtn}>
          {busy === "note" && <Loader2 size={16} className="animate-spin" />} Save note
        </button>
        {status === "new" ? (
          <button type="button" onClick={() => update("rejected")} disabled={!!busy} className={`${secondaryBtn} !text-red-300`}>
            {busy === "rejected" ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />} Reject
          </button>
        ) : (
          <button type="button" onClick={() => update("new")} disabled={!!busy} className={secondaryBtn}>
            {busy === "new" ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />} Back to waiting
          </button>
        )}
      </div>
      {status === "new" && <p className="text-xs text-gray-500">&ldquo;Approve &amp; add member&rdquo; opens the Add Member form filled from this application. Give the membership number and save; the application is then marked approved.</p>}
    </div>
  );
}
