import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";
import CardDownloads from "@/components/CardDownloads";
import CardSides from "@/components/account/CardSides";
import PageHeader from "@/components/account/PageHeader";
import { requireMember } from "@/lib/portal";
import { effectiveStatus } from "@/lib/verification";

export const metadata: Metadata = { title: "My card" };

export default async function MyCardPage() {
  const { member } = await requireMember();
  const id = String(member._id);
  const active = effectiveStatus(member.status, member.expiryDate) === "Active";

  return (
    <>
      <PageHeader eyebrow="My account" title="Membership card" intro="Your card at standard ATM-card size (85.6 × 54 mm). Download it, save the pictures to your phone, or print it." />
      {active ? (
        <>
          <CardSides memberId={id} />
          <section className="mt-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <h2 className="font-bold text-ink">Download or print</h2>
            <p className="mt-0.5 text-sm text-muted">The PDF has both sides at the real size, ready for a card printer.</p>
            <CardDownloads memberId={id} />
            <p className="mt-4 text-xs text-muted flex items-start gap-1.5">
              <Camera size={13} className="mt-0.5 shrink-0" aria-hidden />
              <span>The card uses your current photo. To change it, go to <Link href="/account/profile#photo" className="font-semibold text-forest hover:underline">My profile</Link>.</span>
            </p>
          </section>
        </>
      ) : (
        <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          Your membership is not active, so the card is not available. Please contact the Chamber office to renew.
        </p>
      )}
    </>
  );
}
