import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { isValidObjectId, type Types } from "mongoose";
import Member from "@/models/Member";
import Application from "@/models/Application";
import Account from "@/models/Account";
import { generatePassword, hashPortalPassword, memberLoginKey } from "@/lib/portal";
import { requireAdmin } from "@/lib/admin";
import { normalizeFrame } from "@/lib/photoFrame";
import { adminMemberQuery, memberSaveError, revalidateMemberPages } from "@/lib/members";
import { districtOptions } from "@/lib/districts";
import { formatMemberNo } from "@/lib/memberNumber";
import { cardNumberQuery } from "@/lib/verification";

// GET — paginated member list for admin table
export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page     = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit    = Math.min(50, parseInt(searchParams.get("limit") ?? "20"));
    const query    = adminMemberQuery(searchParams);

    const [total, members, districts] = await Promise.all([
      Member.countDocuments(query),
      Member.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Member.distinct("district"),
    ]);

    return NextResponse.json({ members, total, page, totalPages: Math.ceil(total / limit), districts: districtOptions(districts) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST — create new member. With applicationId, the website application it came from is marked approved
// and the member gets a website login; its password is returned only this once.
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectDB();
    const { applicationId, ...body } = await req.json();
    if (body.photoFrame) body.photoFrame = normalizeFrame(body.photoFrame);
    body.membershipNo = formatMemberNo(String(body.membershipNo ?? ""));
    if (!body.membershipNo) return NextResponse.json({ error: "Membership No is required." }, { status: 400 });

    // Check duplicate membershipNo (ignoring spacing/punctuation) or CNIC; blank values are not identifiers.
    const keys = [
      cardNumberQuery(body.membershipNo) ?? { membershipNo: body.membershipNo },
      body.cnic && { cnic: body.cnic },
    ].filter(Boolean);
    const existing = keys.length && await Member.findOne({ $or: keys });
    if (existing) {
      return NextResponse.json(
        { error: "A member with this Membership No or CNIC already exists." },
        { status: 409 }
      );
    }

    const member = await Member.create(body);
    if (typeof applicationId === "string" && isValidObjectId(applicationId)) {
      await Application.updateOne(
        { _id: applicationId, status: { $ne: "approved" } },
        { $set: { status: "approved", member: member._id, reviewedBy: admin.name || admin.login, reviewedAt: new Date() } },
      );
    }
    const login = typeof applicationId === "string" ? await createLogin(member._id, member.membershipNo ?? "") : undefined;
    revalidateMemberPages(String(member._id));
    return NextResponse.json({ member, ...login }, { status: 201 });
  } catch (err: unknown) {
    const { error, status } = memberSaveError(err);
    return NextResponse.json({ error }, { status });
  }
}

/** A login for a member just added from an application. A failure here does not undo the member: the admin can still create the login from the member page. */
async function createLogin(memberId: Types.ObjectId, membershipNo: string): Promise<{ login: { membershipNo: string; password: string } } | { loginError: string }> {
  const problem = { loginError: "The member was added, but the login could not be made. Create it from the member page." };
  try {
    const key = memberLoginKey(membershipNo);
    if (!key || await Account.exists({ $or: [{ login: key }, { member: memberId }] })) return problem;
    const password = generatePassword();
    await Account.create({ kind: "member", login: key, member: memberId, passwordHash: await hashPortalPassword(password), mustChangePassword: true });
    return { login: { membershipNo, password } };
  } catch (err) {
    console.error("[new member login]", err);
    return problem;
  }
}
