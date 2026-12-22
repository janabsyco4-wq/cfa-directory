import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import MemberForm, { type MemberFormData } from "@/components/admin/MemberForm";
import { connectDB } from "@/lib/mongodb";
import { categoryInfo } from "@/lib/membership";
import Application from "@/models/Application";

export const metadata: Metadata = { title: "Add Member" };

/** "Muhammad Ali Khan" → first "Muhammad Ali", last "Khan". */
function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] } : { firstName: full.trim(), lastName: "" };
}

export default async function NewMemberPage({ searchParams }: PageProps<"/admin/members/new">) {
  const { application } = await searchParams;
  if (typeof application !== "string" || !isValidObjectId(application)) return <MemberForm mode="new" />;

  await connectDB();
  const a = await Application.findById(application).lean();
  if (!a || a.status === "approved") return <MemberForm mode="new" />;
  const initial: Partial<MemberFormData> = {
    ...splitName(a.fullName),
    fatherName: a.fatherName,
    cnic: a.cnic,
    phone: a.phone,
    whatsapp: a.whatsapp || a.phone,
    email: a.email,
    ntn: a.businessNtn || a.ntn,
    address: a.address,
    district: a.district,
    businessName: a.firmName || a.organization || a.institution,
    businessType: a.nature,
    department: a.program,
    designation: a.designation,
    membershipCategory: a.category,
    fee: categoryInfo(a.category)?.fee ?? 0,
    photo: a.photo,
  };
  return (
    <>
      <p className="max-w-5xl mx-auto mb-4 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-200">
        Filled from application <b>{a.appNo}</b>. Check the details, give the membership number and save. The application is then marked approved.
      </p>
      <MemberForm mode="new" initialData={initial} applicationId={String(a._id)} />
    </>
  );
}
