import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { ArrowLeft, FileText } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { CORPORATE_DOCUMENTS, STATUS_LABEL, categoryInfo } from "@/lib/membership";
import Application from "@/models/Application";
import ApplicationActions from "./ApplicationActions";

export const metadata: Metadata = { title: "Application" };

const isPdf = (u: string) => /\.pdf($|\?)/i.test(u);
const when = (d?: Date) => d ? d.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" }) : "";

function Block({ title, rows }: { title: string; rows: [string, string | undefined | null][] }) {
  const shown = rows.filter(([, v]) => v);
  if (!shown.length) return null;
  return (
    <section className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
      <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">{title}</p>
      <dl className="mt-3 divide-y divide-gray-800">
        {shown.map(([k, v]) => (
          <div key={k} className="py-2 grid sm:grid-cols-[200px_1fr] gap-x-4">
            <dt className="text-gray-500 text-sm">{k}</dt><dd className="text-white text-sm break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FileTile({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="group block rounded-xl border border-gray-800 bg-gray-950 overflow-hidden hover:border-green-500/50">
      <span className="relative block aspect-[4/3] bg-gray-800">
        {isPdf(url) ? <span className="absolute inset-0 flex items-center justify-center text-gray-400"><FileText size={34} /></span>
          : <Image src={url} alt={label} fill sizes="240px" className="object-cover" />}
      </span>
      <span className="block px-3 py-2 text-xs text-gray-300 group-hover:text-white">{label}</span>
    </a>
  );
}

export default async function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await connectDB();
  const a = await Application.findById(id).lean();
  if (!a) notFound();
  const docLabel = (k: string) => CORPORATE_DOCUMENTS.find((d) => d.id === k)?.label ?? k;
  const person = (p?: { name: string; membershipNo: string; firmPhone: string }) => p?.name ? [p.name, p.membershipNo, p.firmPhone].filter(Boolean).join(" · ") : "";

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Link href="/admin/applications" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"><ArrowLeft size={15} /> Applications</Link>

      <header className="bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col sm:flex-row gap-5">
        <a href={a.photo} target="_blank" rel="noopener noreferrer" className="relative w-28 aspect-[4/5] shrink-0 overflow-hidden rounded-xl bg-gray-800">
          {a.photo && <Image src={a.photo} alt={a.fullName} fill sizes="112px" className="object-cover" />}
        </a>
        <div className="min-w-0 flex-1">
          <p className="text-gray-500 text-xs font-mono">{a.appNo} · sent {when(a.createdAt)}</p>
          <h1 className="mt-1 text-2xl font-extrabold text-white break-words">{a.fullName}</h1>
          <p className="text-gray-300">{a.category} membership{a.firmName || a.organization || a.institution ? ` · ${a.firmName || a.organization || a.institution}` : ""}</p>
          <p className="mt-2 text-sm">
            <span className={`rounded px-2 py-0.5 font-bold ${a.status === "new" ? "bg-amber-500/15 text-amber-300" : a.status === "approved" ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"}`}>
              {a.status === "new" ? "Waiting for review" : STATUS_LABEL[a.status]}
            </span>
            {a.reviewedBy && <span className="ml-2 text-gray-500">by {a.reviewedBy}, {when(a.reviewedAt)}</span>}
          </p>
          <ApplicationActions id={String(a._id)} status={a.status} note={a.adminNote} memberId={a.member ? String(a.member) : undefined} />
        </div>
      </header>

      {a.payment?.amount && (
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-5 grid sm:grid-cols-[1fr_240px] gap-5">
          <div>
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Payment</p>
            <dl className="mt-3 divide-y divide-gray-800">
              {[["Amount", `${a.payment.currency === "USD" ? "US$" : "Rs."} ${a.payment.amount}`], ["Paid by", a.payment.mode], ["Reference / cheque", a.payment.reference], ["Date of payment", a.payment.date]].map(([k, v]) => (
                <div key={k} className="py-2 grid grid-cols-[160px_1fr] gap-x-4"><dt className="text-gray-500 text-sm">{k}</dt><dd className="text-white text-sm font-semibold break-words">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-gray-500">Match the reference and amount with the bank statement before approving.</p>
          </div>
          {a.payment.screenshot && <FileTile url={a.payment.screenshot} label="Payment screenshot (open full size)" />}
        </section>
      )}

      {a.proof && (
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-5 grid sm:grid-cols-[1fr_240px] gap-5">
          <div>
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Proof</p>
            <p className="mt-3 text-white text-sm font-semibold">{categoryInfo(a.category)?.proof?.label ?? "Proof"}</p>
            <p className="mt-1 text-xs text-gray-500">Check that it is genuine and matches the applicant before approving.</p>
          </div>
          <FileTile url={a.proof} label="Proof (open full size)" />
        </section>
      )}

      <Block title="Personal" rows={[
        ["Full name", a.fullName], ["Father's / husband's name", a.fatherName], ["CNIC", a.cnic], ["Date of birth", a.dateOfBirth], ["Gender", a.gender],
        ["Qualification", a.qualification], ["Phone / WhatsApp", a.phone], ["Email", a.email], ["NTN", a.ntn],
        ["Address", a.address], ["City / district", a.district], ["Country", a.country],
      ]} />
      <Block title={a.category === "Student" ? "Institution" : "Organization"} rows={[
        ["Institution", a.institution], ["Degree / programme", a.program],
        ["Organization", a.firmName ? undefined : a.organization], ["Designation", a.designation],
      ]} />
      <Block title="Business" rows={[
        ["Firm / company", a.firmName], ["Nature of business", a.nature], ["Sectors", a.sectors?.join(", ")],
        ["Business address", [a.businessAddress, a.businessDistrict].filter(Boolean).join(", ")], ["Land holding", a.landAcres && `${a.landAcres} acres`],
        ["Office phone", a.officePhone], ["Business NTN", a.businessNtn], ["Proposer", person(a.proposer)], ["Seconder", person(a.seconder)],
      ]} />
      {a.documents?.length > 0 && (
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Documents</p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {a.documents.map((d) => <FileTile key={d.url} url={d.url} label={docLabel(d.kind)} />)}
          </div>
        </section>
      )}
    </div>
  );
}
