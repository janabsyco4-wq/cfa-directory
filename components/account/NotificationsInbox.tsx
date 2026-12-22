"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Bell, CheckCheck, Inbox, Search } from "lucide-react";
import { UNREAD_EVENT } from "@/components/account/AccountShell";
import { fullWhen, shortWhen } from "@/components/account/when";

export interface InboxMessage {
  id: string;
  title: string;
  body: string;
  sentAt: string;
  read: boolean;
}

const LINK = /(https?:\/\/[^\s]+|www\.[^\s]+|\+?92[\d\s-]{9,13}\d|03\d{2}[\s-]?\d{7})/g;

/** The message text with web links and Pakistani phone numbers made tappable. */
function Body({ text }: { text: string }) {
  const parts = text.split(LINK);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
        const isWeb = /^(https?:|www\.)/i.test(p);
        const url = p.replace(/[.,)]+$/, "");
        const tail = p.slice(url.length);
        const href = isWeb ? (url.startsWith("www.") ? `https://${url}` : url) : `tel:${url.replace(/[^\d+]/g, "")}`;
        return (
          <Fragment key={i}>
            <a href={href} target={isWeb ? "_blank" : undefined} rel={isWeb ? "noopener noreferrer" : undefined} className="font-semibold text-forest underline underline-offset-2 [overflow-wrap:anywhere]">{url}</a>{tail}
          </Fragment>
        );
      })}
    </>
  );
}

function markRead(ids: string[]) {
  return fetch("/api/account/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) }).catch(() => undefined);
}

/** Inbox: a list on the left and the open message on the right; one at a time on a phone. */
export default function NotificationsInbox({ initial, openId, from }: { initial: InboxMessage[]; openId?: string; from: string }) {
  // A message opened from a link (?m=...) counts as read straight away.
  const [items, setItems] = useState(() => initial.map((m) => (m.id === openId ? { ...m, read: true } : m)));
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [query, setQuery] = useState("");
  const [openIdState, setOpen] = useState<string | undefined>(() => initial.find((m) => m.id === openId)?.id);
  const open = items.find((m) => m.id === openIdState);
  const unread = items.filter((m) => !m.read).length;

  useEffect(() => { window.dispatchEvent(new CustomEvent(UNREAD_EVENT, { detail: unread })); }, [unread]);

  useEffect(() => {
    if (openId && initial.some((m) => m.id === openId && !m.read)) void markRead([openId]);
  }, [openId, initial]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((m) => (filter === "all" || !m.read) && (!q || `${m.title} ${m.body}`.toLowerCase().includes(q)));
  }, [items, filter, query]);

  function select(m: InboxMessage) {
    setOpen(m.id);
    window.history.replaceState(null, "", `?m=${m.id}`);
    if (!m.read) {
      setItems((list) => list.map((x) => (x.id === m.id ? { ...x, read: true } : x)));
      void markRead([m.id]);
    }
  }

  function back() {
    setOpen(undefined);
    window.history.replaceState(null, "", window.location.pathname);
  }

  function readAll() {
    const ids = items.filter((m) => !m.read).map((m) => m.id);
    if (!ids.length) return;
    setItems((list) => list.map((x) => ({ ...x, read: true })));
    void markRead(ids);
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white px-6 py-14 text-center">
        <span className="mx-auto inline-flex w-14 h-14 items-center justify-center rounded-full bg-forest/8 text-forest"><Bell size={26} aria-hidden /></span>
        <p className="mt-4 font-bold text-ink">No notifications yet</p>
        <p className="mt-1 text-sm text-muted">When the Chamber sends an announcement, it will appear here.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-white overflow-hidden lg:grid lg:grid-cols-[minmax(300px,380px)_1fr] lg:min-h-[560px]">
      {/* List */}
      <div className={`${open ? "hidden lg:flex" : "flex"} flex-col lg:border-r border-line min-w-0`}>
        <div className="p-3 sm:p-4 border-b border-line space-y-3">
          <label className="relative block">
            <span className="sr-only">Search notifications</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search"
              className="w-full min-h-11 rounded-lg border border-line bg-canvas pl-9 pr-3 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-forest/25 focus:border-forest" />
          </label>
          <div className="flex items-center gap-2">
            <div role="tablist" aria-label="Show" className="inline-flex rounded-lg bg-canvas p-1 ring-1 ring-line">
              {(["all", "unread"] as const).map((f) => (
                <button key={f} role="tab" type="button" aria-selected={filter === f} onClick={() => setFilter(f)}
                  className={`px-3 min-h-8 rounded-md text-sm font-semibold transition ${filter === f ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                  {f === "all" ? "All" : `Unread${unread ? ` (${unread})` : ""}`}
                </button>
              ))}
            </div>
            <button type="button" onClick={readAll} disabled={!unread}
              className="ml-auto inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-lg text-sm font-semibold text-forest hover:bg-canvas disabled:text-muted/60 disabled:hover:bg-transparent">
              <CheckCheck size={16} aria-hidden /> Mark all read
            </button>
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">{query ? "Nothing matches your search." : "No unread notifications."}</p>
        ) : (
          <ul className="divide-y divide-line overflow-y-auto lg:max-h-[640px]">
            {shown.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => select(m)} aria-current={m.id === open?.id ? "true" : undefined}
                  className={`w-full text-left flex gap-3 px-4 py-3.5 transition ${m.id === open?.id ? "bg-forest/8" : "hover:bg-canvas"}`}>
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${m.read ? "bg-transparent" : "bg-gold"}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={`flex-1 truncate text-sm ${m.read ? "font-medium text-ink" : "font-bold text-ink"}`}>{m.title}</span>
                      <span className={`text-[11px] whitespace-nowrap ${m.read ? "text-muted" : "font-bold text-forest"}`}>{shortWhen(m.sentAt)}</span>
                    </span>
                    <span className="mt-0.5 block text-[13px] text-muted line-clamp-2">{m.body.replace(/\s+/g, " ")}</span>
                  </span>
                  {!m.read && <span className="sr-only">Unread</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Open message */}
      <div className={`${open ? "block" : "hidden lg:flex"} min-w-0 lg:items-stretch`}>
        {open ? (
          <article className="p-5 sm:p-7 w-full">
            <button type="button" onClick={back} className="lg:hidden -ml-2 mb-3 inline-flex items-center gap-1.5 min-h-10 px-2 rounded-lg text-sm font-semibold text-forest hover:bg-canvas">
              <ArrowLeft size={17} aria-hidden /> All notifications
            </button>
            <h2 className="text-xl sm:text-2xl font-extrabold text-ink break-words text-balance">{open.title}</h2>
            <div className="mt-3 flex items-center gap-3 pb-4 border-b border-line">
              <span className="w-10 h-10 shrink-0 rounded-full bg-forest text-white inline-flex items-center justify-center text-sm font-bold" aria-hidden>CFA</span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-ink truncate">{from}</span>
                <span className="block text-xs text-muted">{fullWhen(open.sentAt)}</span>
              </span>
            </div>
            <div className="mt-5 text-[15px] leading-7 text-ink whitespace-pre-line break-words"><Body text={open.body} /></div>
          </article>
        ) : (
          <div className="m-auto text-center px-6 py-16">
            <Inbox size={36} className="mx-auto text-line" aria-hidden />
            <p className="mt-3 text-sm text-muted">Choose a notification to read it.</p>
          </div>
        )}
      </div>
    </div>
  );
}
