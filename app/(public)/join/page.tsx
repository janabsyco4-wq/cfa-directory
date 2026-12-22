import type { Metadata } from "next";
import { Clock, FileCheck2, ShieldCheck } from "lucide-react";
import JoinForm from "@/components/join/JoinForm";
import { getDistricts } from "@/lib/members";
import { districtOptions } from "@/lib/districts";
import { contact } from "@/lib/site";

export const metadata: Metadata = {
  title: "Become a member",
  description: "Apply online for membership of the Chamber of Food & Agriculture Pakistan: Corporate, Executive, Associate, Overseas, Women and Student.",
  alternates: { canonical: "/join" },
};

// The district suggestions come from member records; refreshed hourly.
export const revalidate = 3600;

export default async function JoinPage() {
  const districts = districtOptions(await getDistricts().catch(() => []));
  return (
    <div className="bg-canvas">
      <section className="bg-forest text-white">
        <div className="container-site py-10 sm:py-14">
          <p className="text-gold text-xs font-bold tracking-[0.2em] uppercase">Membership</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-balance">Become a member</h1>
          <p className="mt-3 max-w-2xl text-white/80">
            Apply online in a few minutes. Corporate members fill in the full form with documents; everyone else gives the basic details.
            Pay the fee by bank transfer and upload the screenshot.
          </p>
          <ul className="mt-6 grid sm:grid-cols-3 gap-3 max-w-3xl text-sm">
            {[
              { icon: Clock, t: "About 5 minutes; your progress is saved on this phone" },
              { icon: FileCheck2, t: "Checked by the Chamber office" },
              { icon: ShieldCheck, t: "Approved members get a card, certificate and login" },
            ].map((x) => (
              <li key={x.t} className="flex items-start gap-2.5 rounded-xl bg-white/10 px-3.5 py-3">
                <x.icon size={17} className="mt-0.5 shrink-0 text-gold" aria-hidden /> <span className="text-white/90">{x.t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="container-site py-8 sm:py-12 max-w-4xl">
        <JoinForm districts={districts} />
        <p className="mt-8 text-center text-xs text-muted">
          Prefer paper? Email the printed form to {contact.emails[0]} or call {contact.phone.display}.
        </p>
      </div>
    </div>
  );
}
