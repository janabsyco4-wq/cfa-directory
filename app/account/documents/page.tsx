import type { Metadata } from "next";
import { Award, FileBadge } from "lucide-react";
import CertificateDownload from "@/components/CertificateDownload";
import MemberNotifications from "@/components/MemberNotifications";
import PageHeader from "@/components/account/PageHeader";
import { requireMember } from "@/lib/portal";
import { getVerificationById } from "@/lib/verification";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage() {
  const { member } = await requireMember();
  const record = await getVerificationById(String(member._id));
  if (!record) return null;
  const active = record.status === "Active";

  return (
    <>
      <PageHeader eyebrow="My account" title="Documents" intro="Your membership certificate and the official notifications the Chamber has issued to you." />

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold text-ink"><Award size={18} className="text-forest" aria-hidden /> Membership certificate</h2>
        {active ? (
          <>
            <p className="mt-0.5 text-sm text-muted">A4 certificate with the Chamber&apos;s seal, ready to print and frame.</p>
            <div className="max-w-xl"><CertificateDownload memberId={record.id} name={record.name} /></div>
          </>
        ) : (
          <p className="mt-1 text-sm text-amber-800">Your membership is not active, so the certificate is not available. Please contact the Chamber office to renew.</p>
        )}
      </section>

      <div className="mt-5 rounded-2xl border border-line bg-white overflow-hidden">
        {record.notifications.length > 0 ? (
          <div className="[&>section]:border-t-0">
            <MemberNotifications items={record.notifications} />
          </div>
        ) : (
          <div className="p-5 sm:p-6">
            <h2 id="notifications" className="flex items-center gap-2 font-bold text-ink"><FileBadge size={18} className="text-forest" aria-hidden /> Official notifications</h2>
            <p className="mt-1 text-sm text-muted">No notification has been issued to you yet. When the Chamber appoints you to a post, the notification letter will appear here.</p>
          </div>
        )}
      </div>
    </>
  );
}
