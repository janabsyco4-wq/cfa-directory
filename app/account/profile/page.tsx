import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, MessageCircle, Phone } from "lucide-react";
import PageHeader from "@/components/account/PageHeader";
import PhotoEditor from "@/components/account/PhotoEditor";
import { day } from "@/components/account/when";
import { getPublicContact } from "@/lib/organization";
import { normalizeFrame } from "@/lib/photoFrame";
import { requireMember } from "@/lib/portal";

export const metadata: Metadata = { title: "My profile" };

/** "35202-1234567-1" shown as "35202-*******-1". */
const maskCnic = (c?: string) => {
  const d = (c ?? "").replace(/\D/g, "");
  return d.length === 13 ? `${d.slice(0, 5)}-*******-${d.slice(12)}` : c ? "On record" : "";
};
const clean = (v?: string | null) => (v && v.trim() && v.trim().toUpperCase() !== "N/A" ? v.trim() : "");

export default async function ProfilePage() {
  const { account, member } = await requireMember();
  const contact = await getPublicContact();
  const name = `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim();

  const groups: { title: string; rows: [string, string][] }[] = [
    { title: "Personal", rows: [
      ["Full name", name],
      ["Father's / husband's name", clean(member.fatherName)],
      ["CNIC", maskCnic(member.cnic)],
      ["Phone", clean(member.phone)],
      ["WhatsApp", clean(member.whatsapp)],
      ["Email", clean(member.email)],
      ["Address", clean(member.address)],
      ["District", clean(member.district)],
    ] },
    { title: "Membership", rows: [
      ["Membership number", member.membershipNo],
      ["Category", member.membershipCategory],
      ["Designation", clean(member.designation)],
      ["Organization", [clean(member.businessName), clean(member.department)].filter(Boolean).join(" · ")],
      ["Business type", clean(member.businessType)],
      ["Joining date", day(member.joinedDate)],
      ["Expiry date", day(member.expiryDate)],
      ["Login", account.login],
    ] },
  ];

  return (
    <>
      <PageHeader eyebrow="My account" title="My profile" />
      <div className="grid gap-5 lg:grid-cols-[320px_1fr] items-start">
        <section id="photo" className="rounded-2xl border border-line bg-white p-5 sm:p-6 scroll-mt-24">
          <h2 className="font-bold text-ink">Photo</h2>
          <p className="mt-0.5 text-sm text-muted">Shown on your membership card and your page in the member directory.</p>
          <PhotoEditor photo={member.photo || undefined} frame={member.photo && member.photoFrame ? normalizeFrame(member.photoFrame) : undefined} name={name} />
        </section>

        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.title} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
              <h2 className="font-bold text-ink">{g.title}</h2>
              <dl className="mt-3 divide-y divide-line">
                {g.rows.map(([k, v]) => (
                  <div key={k} className="py-2.5 grid sm:grid-cols-[200px_1fr] gap-x-4 gap-y-0.5">
                    <dt className="text-xs sm:text-sm text-muted">{k}</dt>
                    <dd className={`text-[15px] font-semibold break-words ${v ? "text-ink" : "text-muted/60 font-normal"} ${k === "Membership number" || k === "Login" ? "font-mono text-sm" : ""}`}>{v || "Not given"}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          <section className="rounded-2xl border border-line bg-canvas p-5 sm:p-6">
            <h2 className="font-bold text-ink">Something wrong?</h2>
            <p className="mt-0.5 text-sm text-muted">Your details are kept by the Chamber office. Call or WhatsApp them to correct anything above.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={contact.phone.href} className="btn btn-outline !min-h-11"><Phone size={15} aria-hidden /> {contact.phone.display}</a>
              <a href={`https://wa.me/${contact.mobile.href.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline !min-h-11">
                <MessageCircle size={15} aria-hidden /> WhatsApp
              </a>
              <Link href="/account/password" className="btn btn-outline !min-h-11"><KeyRound size={15} aria-hidden /> Change password</Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
