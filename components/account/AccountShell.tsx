"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell, CreditCard, FileBadge, Globe, KeyRound, LayoutDashboard, Loader2, LogOut, UserRound, type LucideIcon,
} from "lucide-react";
import MemberPhoto from "@/components/MemberPhoto";
import IdleGuard from "@/components/account/IdleGuard";
import type { PhotoFrame } from "@/lib/photoFrame";

type Item = { href: string; label: string; short: string; icon: LucideIcon; badge?: boolean; mobile?: boolean };

const ITEMS: Item[] = [
  { href: "/account",               label: "Overview",      short: "Home",      icon: LayoutDashboard, mobile: true },
  { href: "/account/notifications", label: "Notifications", short: "Inbox",     icon: Bell, badge: true, mobile: true },
  { href: "/account/card",          label: "My card",       short: "Card",      icon: CreditCard, mobile: true },
  { href: "/account/documents",     label: "Documents",     short: "Documents", icon: FileBadge, mobile: true },
  { href: "/account/profile",       label: "My profile",    short: "Profile",   icon: UserRound, mobile: true },
  { href: "/account/password",      label: "Password",      short: "Password",  icon: KeyRound },
];

/** Sent by the inbox when messages are read, so the menu's count drops at once. */
export const UNREAD_EVENT = "cfa:unread";

const isActive = (path: string, href: string) => (href === "/account" ? path === href : path === href || path.startsWith(`${href}/`));

function Badge({ n, className = "" }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <span className={`min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-gold text-[11px] font-bold text-forest-deep tabular-nums ${className}`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

export default function AccountShell({
  name, membershipNo, photo, frame, unread: initialUnread, idleMs, children,
}: {
  name: string; membershipNo: string; photo?: string; frame?: PhotoFrame; unread: number; idleMs?: number; children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(initialUnread);
  const [signingOut, setSigningOut] = useState(false);

  // The server count wins whenever the layout renders again (after a refresh or navigation).
  const [seen, setSeen] = useState(initialUnread);
  if (seen !== initialUnread) { setSeen(initialUnread); setUnread(initialUnread); }

  useEffect(() => {
    const on = (e: Event) => setUnread((e as CustomEvent<number>).detail);
    window.addEventListener(UNREAD_EVENT, on);
    return () => window.removeEventListener(UNREAD_EVENT, on);
  }, []);

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/account/logout", { method: "POST" }).catch(() => undefined);
    // A full page load, so nothing of this account stays in memory for the next person.
    window.location.replace("/login");
  }

  const avatar = (size: string) => (
    <span className={`relative ${size} shrink-0 overflow-hidden rounded-full bg-canvas ring-1 ring-line`}>
      <MemberPhoto src={photo} frame={frame} alt="" sizes="40px" />
    </span>
  );

  return (
    <div className="min-h-dvh bg-canvas lg:pl-64">
      {idleMs && <IdleGuard idleMs={idleMs} />}
      {/* Side menu: computers and tablets in landscape */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-line bg-white">
        <Link href="/" className="h-16 flex items-center gap-2.5 px-5 border-b border-line">
          <Image src="/logo.avif" alt="" width={36} height={36} className="w-9 h-9 object-contain" />
          <span className="leading-tight">
            <span className="block text-[13px] font-bold text-ink">Chamber of Food &amp; Agriculture</span>
            <span className="block text-[10px] font-bold tracking-[0.2em] text-gold">PAKISTAN</span>
          </span>
        </Link>
        <nav aria-label="My account" className="flex-1 overflow-y-auto p-3 space-y-1">
          {ITEMS.map((it) => {
            const on = isActive(pathname, it.href);
            return (
              <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 min-h-11 text-sm font-semibold transition ${on ? "bg-forest text-white" : "text-ink hover:bg-canvas"}`}>
                <it.icon size={18} aria-hidden className={on ? "text-white" : "text-forest"} />
                <span className="flex-1">{it.label}</span>
                {it.badge && <Badge n={unread} />}
              </Link>
            );
          })}
          <div className="pt-3 mt-3 border-t border-line space-y-1">
            <Link href="/" className="flex items-center gap-3 rounded-lg px-3 min-h-11 text-sm font-semibold text-muted hover:bg-canvas hover:text-ink transition">
              <Globe size={18} aria-hidden /> Main website
            </Link>
            <button type="button" onClick={signOut} disabled={signingOut}
              className="w-full flex items-center gap-3 rounded-lg px-3 min-h-11 text-sm font-semibold text-muted hover:bg-red-50 hover:text-red-700 transition">
              {signingOut ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <LogOut size={18} aria-hidden />} Sign out
            </button>
          </div>
        </nav>
        <div className="p-3 border-t border-line">
          <Link href="/account/profile" className="flex items-center gap-3 rounded-lg p-2 hover:bg-canvas transition">
            {avatar("w-10 h-10")}
            <span className="min-w-0">
              <span className="block text-sm font-bold text-ink truncate">{name}</span>
              <span className="block text-[11px] font-mono text-muted truncate">{membershipNo}</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* Top bar: phones and small tablets */}
      <header className="lg:hidden sticky top-0 z-40 h-16 border-b border-line bg-white/95 backdrop-blur">
        <div className="h-full px-4 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 min-w-0 flex-1">
            <Image src="/logo.avif" alt="" width={34} height={34} className="w-[34px] h-[34px] object-contain shrink-0" />
            <span className="text-sm font-bold text-ink truncate">My account</span>
          </Link>
          <Link href="/account/notifications" aria-label={`Notifications${unread ? `, ${unread} new` : ""}`}
            className="relative w-11 h-11 inline-flex items-center justify-center rounded-full text-forest hover:bg-canvas">
            <Bell size={21} aria-hidden />
            <Badge n={unread} className="absolute -top-0.5 -right-0.5 !h-[18px] !min-w-[18px] !px-1 !text-[10px]" />
          </Link>
          <Link href="/account/profile" aria-label="My profile">{avatar("w-9 h-9 block")}</Link>
          <button type="button" onClick={signOut} disabled={signingOut} aria-label="Sign out" title="Sign out"
            className="-mr-2 w-11 h-11 inline-flex items-center justify-center rounded-full text-muted hover:bg-red-50 hover:text-red-700">
            {signingOut ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <LogOut size={20} aria-hidden />}
          </button>
        </div>
      </header>

      <main className="px-4 sm:px-6 lg:px-10 py-5 sm:py-8 pb-28 lg:pb-12 max-w-6xl">{children}</main>

      {/* Bottom tabs: phones and small tablets */}
      <nav aria-label="My account" className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5">
          {ITEMS.filter((it) => it.mobile).map((it) => {
            const on = isActive(pathname, it.href);
            return (
              <li key={it.href}>
                <Link href={it.href} aria-current={on ? "page" : undefined}
                  className={`relative flex flex-col items-center justify-center gap-0.5 h-16 text-[11px] font-semibold ${on ? "text-forest" : "text-muted"}`}>
                  <span className={`relative inline-flex items-center justify-center w-12 h-7 rounded-full transition ${on ? "bg-forest/10" : ""}`}>
                    <it.icon size={20} aria-hidden />
                    {it.badge && <Badge n={unread} className="absolute -top-1 right-0.5 !h-[17px] !min-w-[17px] !px-1 !text-[10px]" />}
                  </span>
                  {it.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
