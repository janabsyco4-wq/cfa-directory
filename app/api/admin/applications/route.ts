import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import Application from "@/models/Application";
import type { ApplicationStatus } from "@/lib/membership";

// GET /api/admin/applications?status=new — applications, newest first. ?count=1 gives only the
// number still waiting, for the menu.
export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const sp = req.nextUrl.searchParams;
  if (sp.get("count")) return NextResponse.json({ waiting: await Application.countDocuments({ status: "new" }) });
  const status = sp.get("status");
  const filter: { status?: ApplicationStatus } = status === "new" || status === "approved" || status === "rejected" ? { status } : {};
  const list = await Application.find(filter)
    .sort({ createdAt: -1 }).limit(300)
    .select("appNo category status fullName phone district organization firmName institution photo payment.amount payment.currency createdAt")
    .lean();
  return NextResponse.json({
    applications: list.map((a) => ({
      id: String(a._id), appNo: a.appNo, category: a.category, status: a.status, name: a.fullName, phone: a.phone,
      district: a.district, organization: a.firmName || a.organization || a.institution, photo: a.photo,
      paid: a.payment?.amount ? `${a.payment.currency === "USD" ? "US$" : "Rs."} ${a.payment.amount}` : "", sentAt: a.createdAt.toISOString(),
    })),
  });
}
