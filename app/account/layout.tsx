import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell from "@/components/account/AccountShell";
import { connectDB } from "@/lib/mongodb";
import { normalizeFrame } from "@/lib/photoFrame";
import { currentAccount, memberInbox, portalSessionKept } from "@/lib/portal";
import { PORTAL_IDLE_MS } from "@/lib/portalConfig";
import Member from "@/models/Member";

export const metadata: Metadata = {
  title: { template: "%s | My account | CFA Pakistan", default: "My account | CFA Pakistan" },
  robots: { index: false, follow: false },
};

/** The member's own area: a dashboard with its own menu instead of the public site's. */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount();
  if (!account || account.kind !== "member" || !account.member) redirect("/login");

  // Still on the office password: only the "choose your password" page, without the menu.
  if (account.mustChangePassword) {
    return (
      <div className="min-h-dvh bg-canvas">
        <header className="h-16 border-b border-line bg-white">
          <div className="container-site h-full flex items-center">
            <Link href="/" className="flex items-center gap-2.5">
              <Image src="/logo.avif" alt="" width={36} height={36} className="w-9 h-9 object-contain" />
              <span className="text-sm font-bold text-ink">Chamber of Food &amp; Agriculture</span>
            </Link>
          </div>
        </header>
        <main>{children}</main>
      </div>
    );
  }

  await connectDB();
  const member = await Member.findById(account.member).select("firstName lastName membershipNo membershipCategory district photo photoFrame").lean();
  if (!member) redirect("/login");
  const unread = (await memberInbox(account, member)).filter((m) => !m.read).length;

  return (
    <AccountShell
      name={`${member.firstName ?? ""} ${member.lastName ?? ""}`.trim()}
      membershipNo={member.membershipNo}
      photo={member.photo || undefined}
      frame={member.photo && member.photoFrame ? normalizeFrame(member.photoFrame) : undefined}
      unread={unread}
      idleMs={(await portalSessionKept()) ? undefined : PORTAL_IDLE_MS}
    >
      {children}
    </AccountShell>
  );
}
