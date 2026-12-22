"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, Inbox, Loader2, UserRound } from "lucide-react";

type Status = "new" | "approved" | "rejected";
interface Row {
  id: string; appNo: string; category: string; status: Status; name: string; phone: string; district: string;
  organization: string; photo: string; paid: string; sentAt: string;
}

const TABS: { id: Status | ""; label: string }[] = [
  { id: "new", label: "Waiting" }, { id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" }, { id: "", label: "All" },
];
const PILL: Record<Status, string> = {
  new: "bg-amber-500/15 text-amber-300", approved: "bg-green-500/15 text-green-300", rejected: "bg-red-500/15 text-red-300",
};
const LABEL: Record<Status, string> = { new: "Waiting", approved: "Approved", rejected: "Rejected" };
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" });

/** Membership applications sent from the website's "Become a member" form. */
export default function ApplicationsClient() {
  const [tab, setTab] = useState<Status | "">("new");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/applications${tab ? `?status=${tab}` : ""}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { if (!cancelled) { setRows(j.applications); setError(""); } })
      .catch((s) => { if (!cancelled) setError(s === 401 ? "Your session has ended. Please sign in again." : "Could not load applications."); });
    return () => { cancelled = true; };
  }, [tab]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">Applications</h1>
          <p className="text-gray-500 text-sm mt-0.5">From the &ldquo;Become a member&rdquo; form on the website.</p>
        </div>
        <a href="/join" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-green-400 hover:underline">
          Open the form <ExternalLink size={13} aria-hidden />
        </a>
      </header>

      <div role="tablist" className="inline-flex rounded-xl bg-gray-900 border border-gray-800 p-1">
        {TABS.map((t) => (
          <button key={t.label} role="tab" aria-selected={tab === t.id} onClick={() => { setRows(null); setTab(t.id); }}
            className={`px-3.5 min-h-9 rounded-lg text-sm font-semibold transition ${tab === t.id ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"}`}>{t.label}</button>
        ))}
      </div>

      {error ? <p className="text-red-400 text-sm">{error}</p>
        : !rows ? <div className="flex items-center gap-2 text-gray-500 text-sm"><Loader2 size={15} className="animate-spin" /> Loading...</div>
        : rows.length === 0 ? (
          <div className="rounded-2xl border border-gray-800 bg-gray-900 px-6 py-14 text-center">
            <Inbox size={32} className="mx-auto text-gray-600" aria-hidden />
            <p className="mt-3 text-gray-400 text-sm">No applications here.</p>
          </div>
        ) : (
          <ul className="rounded-2xl border border-gray-800 bg-gray-900 divide-y divide-gray-800 overflow-hidden">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/applications/${r.id}`} className="flex items-center gap-3 sm:gap-4 px-4 py-3 hover:bg-gray-800/60 transition">
                  <span className="relative w-11 h-14 shrink-0 overflow-hidden rounded-md bg-gray-800">
                    {r.photo ? <Image src={r.photo} alt="" fill sizes="44px" className="object-cover" /> : <UserRound className="m-auto mt-4 text-gray-600" size={20} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-white font-semibold truncate">{r.name}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${PILL[r.status]}`}>{LABEL[r.status]}</span>
                    </span>
                    <span className="block text-gray-400 text-sm truncate">{r.category}{r.organization ? ` · ${r.organization}` : ""}{r.district ? ` · ${r.district}` : ""}</span>
                    <span className="block text-gray-500 text-xs">{r.appNo} · {when(r.sentAt)}{r.paid ? ` · paid ${r.paid}` : ""}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
