import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Account from "@/models/Account";
import { lockedText, loginKey, recordPortalFailure, startPortalSession } from "@/lib/portal";

// Compared against when the login doesn't exist, so the response time doesn't reveal valid logins.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer-not-a-password", 12);

// POST /api/account/login — { login, password }: sign in to the member portal.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { login?: unknown; password?: unknown } | null;
  const login = typeof body?.login === "string" ? body.login : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!login.trim() || !password) return NextResponse.json({ error: "Enter your membership number and password." }, { status: 400 });

  try {
    await connectDB();
    const account = await Account.findOne({ login: loginKey(login) });
    if (account?.lockUntil && account.lockUntil.getTime() > Date.now()) {
      return NextResponse.json({ error: lockedText(account.lockUntil) }, { status: 429 });
    }
    const ok = account ? await bcrypt.compare(password, account.passwordHash) : await bcrypt.compare(password, DUMMY_HASH);
    if (!account || !ok) {
      if (account) await recordPortalFailure(account);
      return NextResponse.json({ error: "Membership number or password is not correct." }, { status: 401 });
    }
    if (account.disabled) {
      return NextResponse.json({ error: "This login has been turned off. Please contact the Chamber office." }, { status: 403 });
    }
    account.failedLogins = 0;
    account.lockUntil = undefined;
    account.lastLoginAt = new Date();
    await account.save();
    await startPortalSession(account);
    return NextResponse.json({ ok: true, mustChangePassword: account.mustChangePassword });
  } catch (err) {
    console.error("[POST /api/account/login]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
