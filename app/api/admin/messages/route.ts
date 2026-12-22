import { NextRequest, NextResponse } from "next/server";
import { Types, type QueryFilter } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import Member, { type IMember } from "@/models/Member";
import Message, { type MessageAudience } from "@/models/Message";
import Account from "@/models/Account";
import { memberLoginKey } from "@/lib/portal";
import { tidyDistrict } from "@/lib/districts";

/** Every stored spelling of a district: "Jhelum", "JHELUM", "Jhelum ". */
const districtPattern = (name: string) =>
  new RegExp(`^\\s*${name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}\\s*$`, "i");

const AUDIENCES: MessageAudience[] = ["all", "category", "district", "member"];

/** Who an audience reaches, as a filter on members. */
type MemberFilter = QueryFilter<IMember>;
function memberFilter(audience: string, value: string, memberId?: Types.ObjectId): MemberFilter {
  if (audience === "category") return { membershipCategory: value as IMember["membershipCategory"] };
  if (audience === "district") return { district: districtPattern(value) };
  if (audience === "member") return { _id: memberId };
  return {};
}

// GET /api/admin/messages — messages sent so far, newest first, with how many members each reaches.
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const list = await Message.find().sort({ createdAt: -1 }).limit(200).populate<{ member: { _id: Types.ObjectId; membershipNo: string; firstName: string; lastName: string } | null }>("member", "membershipNo firstName lastName").lean();
  const messages = await Promise.all(list.map(async (m) => ({
    id: String(m._id),
    title: m.title,
    body: m.body,
    audience: m.audience,
    value: m.member ? `${m.member.firstName} ${m.member.lastName} (${m.member.membershipNo})`.trim() : m.value,
    sentBy: m.sentBy,
    sentAt: m.createdAt.toISOString(),
    reach: await Member.countDocuments(memberFilter(m.audience, m.value, m.member?._id)),
    readBy: await Account.countDocuments({ readMessages: m._id }),
  })));
  return NextResponse.json({ messages });
}

// POST /api/admin/messages — { title, body, audience, value }: sends a message to members' inboxes.
// For a single member, value is their membership number.
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const title = typeof b.title === "string" ? b.title.trim().slice(0, 140) : "";
  const body = typeof b.body === "string" ? b.body.trim().slice(0, 5000) : "";
  const audience = AUDIENCES.includes(b.audience as MessageAudience) ? (b.audience as MessageAudience) : null;
  const value = typeof b.value === "string" ? (b.audience === "district" ? tidyDistrict(b.value) : b.value.trim()) : "";
  if (!title) return NextResponse.json({ error: "Write a title." }, { status: 400 });
  if (!body) return NextResponse.json({ error: "Write the message." }, { status: 400 });
  if (!audience) return NextResponse.json({ error: "Choose who gets the message." }, { status: 400 });
  if (audience !== "all" && !value) return NextResponse.json({ error: "Choose the category, district or member." }, { status: 400 });

  try {
    await connectDB();
    let member: Types.ObjectId | undefined;
    if (audience === "member") {
      const key = memberLoginKey(value);
      const all = await Member.find({}).select("membershipNo").lean();
      const found = all.find((m) => memberLoginKey(m.membershipNo ?? "") === key);
      if (!found) return NextResponse.json({ error: `No member has the number ${value}.` }, { status: 400 });
      member = found._id;
    }
    const reach = await Member.countDocuments(memberFilter(audience, value, member));
    if (!reach) return NextResponse.json({ error: "No member matches this choice." }, { status: 400 });
    const msg = await Message.create({ title, body, audience, value: audience === "member" ? "" : value, member, sentBy: admin.name || admin.login });
    return NextResponse.json({ id: String(msg._id), reach });
  } catch (err) {
    console.error("[POST /api/admin/messages]", err);
    return NextResponse.json({ error: "The message could not be sent. Please try again." }, { status: 500 });
  }
}
