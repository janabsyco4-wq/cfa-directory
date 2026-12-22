import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle, ArrowRight, Award, Bell, Camera, CreditCard, FileBadge, Printer, ShieldCheck,
} from "lucide-react";
import PageHeader from "@/components/account/PageHeader";
import { day, daysUntil, shortWhen } from "@/components/account/when";
import MemberPhoto from "@/components/MemberPhoto";
import { getPublicContact } from "@/lib/organization";
import { memberInbox, requireMember } from "@/lib/portal";
import { getVerificationById } from "@/lib/verification";

export const metadata: Metadata = { title: "Overview" };

const STATUS_STYLE: Record<string, string> = {
  Active: "bg-emerald-600 text-white",
  Expired: "bg-red-600 text-white",
  Suspended: "bg-amber-500 text-white",
  Inactive: "bg-gray-500 text-white",
};

export default async function AccountOverview() {
  const { account, member } = await requireMember();
  const id = String(member._id);
  const [record, messages, contact] = await Promise.all([getVerificationById(id), memberInbox(account, member), getPublicContact()]);
  if (!record) return null;

  const left = daysUntil(record.expiryDate);
  const unread = messages.filter((m) => !m.read).length;
  const active = record.status === "Active";
  const termDays = record.joinedDate && record.expiryDate ? Math.max(1, daysUntil(record.expiryDate)! - daysUntil(record.joinedDate)!) : 365;
  const used = left === null ? 0 : Math.min(100, Math.max(0, 100 - (left / termDays) * 100));

  const actions = [
    { href: "/account/card", icon: CreditCard, label: "My card", text: "Download or print" },
    { href: `/print/card/${id}`, icon: Printer, label: "Print card", text: "ATM card size", external: true },
    { href: "/account/documents", icon: Award, label: "Certificate", text: "A4, ready to frame" },
    { href: "/account/profile#photo", icon: Camera, label: "Change photo", text: "Shown on your card" },
  ];

  return (
    <>
      <PageHeader eyebrow="My account" title={`Assalam-o-Alaikum, ${member.firstName}`} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Membership */}
        <section className="min-w-0 rounded-2xl bg-forest text-white overflow-hidden relative">
          <div aria-hidden className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/5" />
          <div className="relative p-5 sm:p-6 flex gap-4 sm:gap-5">
            <div className="w-24 sm:w-28 shrink-0">
              <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-white/10 ring-2 ring-white/20">
                <MemberPhoto src={record.photo} frame={record.photoFrame} alt={record.name} sizes="112px" priority />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${STATUS_STYLE[record.status] ?? STATUS_STYLE.Inactive}`}>{record.status}</span>
              <p className="mt-2 text-lg sm:text-xl font-extrabold leading-snug break-words">{record.name}</p>
              <p className="mt-0.5 text-sm text-white/75">{record.designation || `${record.category} Member`}</p>
              <p className="mt-2 font-mono text-[13px] tracking-wide text-gold">{record.membershipNo}</p>
            </div>
          </div>
          <div className="relative border-t border-white/10 px-5 sm:px-6 py-4">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-white/70">{left !== null && left < 0 ? "Expired on" : "Valid until"}</span>
              <span className="font-bold">{day(record.expiryDate) || "—"}</span>
            </div>
            {left !== null && left >= 0 && (
              <>
                <div className="mt-2.5 h-1.5 rounded-full bg-white/15 overflow-hidden" aria-hidden>
                  <div className="h-full rounded-full bg-gold" style={{ width: `${used}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-white/70">{left === 0 ? "Last day today" : `${left} day${left === 1 ? "" : "s"} left`}</p>
              </>
            )}
          </div>
        </section>

        {/* Notifications */}
        <section className="min-w-0 rounded-2xl border border-line bg-white flex flex-col">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-line">
            <Bell size={18} className="text-forest" aria-hidden />
            <h2 className="font-bold text-ink flex-1">Notifications</h2>
            {unread > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-forest-deep">{unread} new</span>}
          </div>
          {messages.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted flex-1">No notifications yet. Announcements from the Chamber will appear here.</p>
          ) : (
            <ul className="divide-y divide-line flex-1">
              {messages.slice(0, 4).map((m) => (
                <li key={m.id}>
                  <Link href={`/account/notifications?m=${m.id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-canvas transition">
                    <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${m.read ? "bg-line" : "bg-gold"}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm truncate ${m.read ? "text-ink" : "font-bold text-ink"}`}>{m.title}</span>
                      <span className="block text-xs text-muted truncate">{m.body.replace(/\s+/g, " ")}</span>
                    </span>
                    <span className="text-[11px] text-muted whitespace-nowrap mt-0.5">{shortWhen(m.sentAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/account/notifications" className="flex items-center justify-center gap-1.5 px-5 py-3 border-t border-line text-sm font-semibold text-forest hover:bg-canvas rounded-b-2xl">
            All notifications <ArrowRight size={15} aria-hidden />
          </Link>
        </section>
      </div>

      {!active && (
        <div role="status" className="mt-4 sm:mt-5 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            Your membership is <b>{record.status.toLowerCase()}</b>, so the card and certificate cannot be downloaded.
            To renew, contact the Chamber office: <a href={contact.phone.href} className="font-bold underline">{contact.phone.display}</a>.
          </p>
        </div>
      )}

      {/* Quick actions */}
      <section aria-label="Quick actions" className="mt-4 sm:mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {actions.map((a) => (
          <Link key={a.label} href={a.href} target={a.external ? "_blank" : undefined} rel={a.external ? "noopener noreferrer" : undefined}
            className="group rounded-2xl border border-line bg-white p-4 sm:p-5 hover:border-forest/40 hover:shadow-sm transition">
            <span className="inline-flex w-10 h-10 items-center justify-center rounded-xl bg-forest/8 text-forest group-hover:bg-forest group-hover:text-white transition">
              <a.icon size={19} aria-hidden />
            </span>
            <span className="mt-3 block text-sm font-bold text-ink">{a.label}</span>
            <span className="block text-xs text-muted">{a.text}</span>
          </Link>
        ))}
      </section>

      {/* Membership details */}
      <section className="mt-4 sm:mt-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-forest" aria-hidden />
          <h2 className="font-bold text-ink flex-1">Membership</h2>
          <Link href="/account/profile" className="text-sm font-semibold text-forest hover:underline">My profile</Link>
        </div>
        <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4">
          {[
            ["Category", record.category],
            ["District", record.district],
            ["Member since", day(record.joinedDate)],
            ["Official notifications", String(record.notifications.length)],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{k}</dt>
              <dd className="mt-0.5 text-[15px] font-bold text-ink break-words">{v || "—"}</dd>
            </div>
          ))}
        </dl>
        {record.notifications.length > 0 && (
          <Link href="/account/documents#notifications" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
            <FileBadge size={15} aria-hidden /> View your official notifications
          </Link>
        )}
      </section>
    </>
  );
}
