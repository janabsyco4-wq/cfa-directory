"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCheck, Loader2, Send, Trash2, Users } from "lucide-react";
import { Feedback, Field, inputCls, Panel, primaryBtn } from "@/components/admin/FormField";

type Audience = "all" | "category" | "district" | "member";

interface SentMessage {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  value: string;
  sentBy: string;
  sentAt: string;
  reach: number;
  readBy: number;
}

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

function audienceText(m: Pick<SentMessage, "audience" | "value">) {
  if (m.audience === "all") return "All members";
  if (m.audience === "category") return `${m.value} members`;
  if (m.audience === "district") return `Members in ${m.value}`;
  return m.value || "One member";
}

/** Send a message to members' inboxes (shown when they sign in), and see what was sent. */
export default function MessagesClient({ categories, districts }: { categories: string[]; districts: string[] }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sent, setSent] = useState<SentMessage[] | null>(null);
  const [removing, setRemoving] = useState("");

  // Bumped to fetch the list again after sending or removing.
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/messages")
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((json) => { if (!cancelled) setSent(json?.messages ?? []); });
    return () => { cancelled = true; };
  }, [version]);

  function pickAudience(a: Audience) {
    setAudience(a);
    setValue(a === "category" ? categories[0] ?? "" : a === "district" ? districts[0] ?? "" : "");
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    setError(""); setSuccess("");
    if (!window.confirm(`Send "${title}" to ${audienceText({ audience, value })}?`)) return;
    setSending(true);
    try {
      const res = await fetch("/api/admin/messages", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, body, audience, value }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return setError(res.status === 401 ? "Your session has ended. Please sign in again." : json.error ?? "The message could not be sent.");
      setSuccess(`Sent to ${json.reach} member${json.reach === 1 ? "" : "s"}. They will see it in their account when they sign in.`);
      setTitle(""); setBody("");
      load();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  async function remove(m: SentMessage) {
    if (!window.confirm(`Remove "${m.title}" from every inbox?`)) return;
    setRemoving(m.id);
    await fetch(`/api/admin/messages/${m.id}`, { method: "DELETE" }).catch(() => null);
    setRemoving("");
    load();
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white">Messages</h1>
        <p className="text-gray-500 text-sm mt-0.5">Send an announcement to members. It appears in their account inbox on the website when they sign in.</p>
      </header>

      <Panel title="New message">
        <form onSubmit={send} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Send to" required>
              <select value={audience} onChange={(e) => pickAudience(e.target.value as Audience)} className={inputCls}>
                <option value="all">All members</option>
                <option value="category">One category</option>
                <option value="district">One district</option>
                <option value="member">One member</option>
              </select>
            </Field>
            {audience === "category" && (
              <Field label="Category" required>
                <select value={value} onChange={(e) => setValue(e.target.value)} className={inputCls}>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
            )}
            {audience === "district" && (
              <Field label="District" required>
                <select value={value} onChange={(e) => setValue(e.target.value)} className={inputCls}>
                  {districts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </Field>
            )}
            {audience === "member" && (
              <Field label="Membership number" required>
                <input value={value} onChange={(e) => setValue(e.target.value)} className={inputCls} placeholder="e.g. EMCN 0092 CFAP 1052" required />
              </Field>
            )}
          </div>
          <Field label="Title" required>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} className={inputCls} placeholder="e.g. General body meeting on 5 January" required />
          </Field>
          <Field label="Message" required>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} rows={6} className={inputCls} required />
          </Field>
          <Feedback error={error} success={success} />
          <button type="submit" disabled={sending} className={primaryBtn}>
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send message
          </button>
        </form>
      </Panel>

      <Panel title="Sent messages">
        {!sent ? (
          <div className="flex items-center gap-2 text-gray-500 text-sm"><Loader2 size={15} className="animate-spin" /> Loading...</div>
        ) : sent.length === 0 ? (
          <p className="text-gray-500 text-sm">Nothing sent yet.</p>
        ) : (
          <ul className="divide-y divide-gray-800 -my-2">
            {sent.map((m) => (
              <li key={m.id} className="py-3 flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-white text-sm font-semibold break-words">{m.title}</p>
                  <p className="text-gray-400 text-sm mt-1 whitespace-pre-line break-words line-clamp-3">{m.body}</p>
                  <p className="text-gray-500 text-xs mt-1.5 flex flex-wrap items-center gap-x-2">
                    <span className="inline-flex items-center gap-1"><Users size={12} aria-hidden /> {audienceText(m)} · {m.reach}</span>
                    <span className="inline-flex items-center gap-1 text-green-400"><CheckCheck size={12} aria-hidden /> Read by {m.readBy}</span>
                    <span>{when(m.sentAt)}{m.sentBy ? ` · ${m.sentBy}` : ""}</span>
                  </p>
                </div>
                <button type="button" onClick={() => remove(m)} disabled={!!removing} title="Remove" aria-label={`Remove message ${m.title}`}
                  className="p-2.5 rounded-lg text-gray-400 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40 transition">
                  {removing === m.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
