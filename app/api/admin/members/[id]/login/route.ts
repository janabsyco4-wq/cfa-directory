import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import Member from "@/models/Member";
import Account from "@/models/Account";
import { generatePassword, hashPortalPassword, memberLoginKey } from "@/lib/portal";

type Params = { params: Promise<{ id: string }> };

function status(a: { login: string; disabled: boolean; mustChangePassword: boolean; lastLoginAt?: Date; createdAt: Date } | null) {
  if (!a) return { exists: false };
  return {
    exists: true,
    login: a.login,
    disabled: a.disabled,
    mustChangePassword: a.mustChangePassword,
    lastLoginAt: a.lastLoginAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}

// GET /api/admin/members/:id/login — whether this member has a portal login.
export async function GET(_req: NextRequest, { params }: Params) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();
  return NextResponse.json(status(await Account.findOne({ member: id }).lean()));
}

// POST /api/admin/members/:id/login — { action: "reset" | "disable" | "enable" }.
// "reset" creates the login if needed and gives it a new password, returned only this once;
// the member must change it at first sign-in.
export async function POST(req: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { action } = ((await req.json().catch(() => null)) ?? {}) as { action?: string };

  try {
    await connectDB();
    const member = await Member.findById(id).select("membershipNo").lean();
    if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const login = memberLoginKey(member.membershipNo ?? "");
    if (!login) return NextResponse.json({ error: "This member has no membership number yet." }, { status: 400 });
    let account = await Account.findOne({ member: id });

    if (action === "reset") {
      const clash = await Account.findOne({ login, member: { $ne: member._id } }).lean();
      if (clash) return NextResponse.json({ error: "Another login already uses this membership number." }, { status: 409 });
      const password = generatePassword();
      const passwordHash = await hashPortalPassword(password);
      if (account) {
        account.login = login;
        account.passwordHash = passwordHash;
        account.mustChangePassword = true;
        account.disabled = false;
        account.failedLogins = 0;
        account.lockUntil = undefined;
        account.sessionVersion += 1;
        await account.save();
      } else {
        account = await Account.create({ kind: "member", login, member: member._id, passwordHash, mustChangePassword: true });
      }
      return NextResponse.json({ ...status(account), password });
    }

    if (action === "disable" || action === "enable") {
      if (!account) return NextResponse.json({ error: "This member has no login yet." }, { status: 400 });
      account.disabled = action === "disable";
      if (account.disabled) account.sessionVersion += 1;
      await account.save();
      return NextResponse.json(status(account));
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[POST member login]", err);
    return NextResponse.json({ error: "The login could not be saved. Please try again." }, { status: 500 });
  }
}
