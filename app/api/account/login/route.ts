import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import Account from "@/models/Account";
import { isPortalLocked, lockedText, loginKey, recordPortalFailure, startPortalSession } from "@/lib/portal";
import { takeAttempt } from "@/lib/rateLimit";

// Compared against when the login doesn't exist, so the response time doesn't reveal valid logins.
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer-not-a-password", 12);

// Wrong passwords from one internet address, over all members: stops one guess being tried on many logins.
const ADDRESS_MAX = 30;
const ADDRESS_WINDOW_MS = 15 * 60 * 1000;

// POST /api/account/login — { login, password, keep? }: sign in to the member portal.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { login?: unknown; password?: unknown; keep?: unknown } | null;
  const login = typeof body?.login === "string" ? body.login : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!login.trim() || !password) return NextResponse.json({ error: "Enter your membership number and password." }, { status: 400 });

  const wrong = () => NextResponse.json({ error: "Membership number or password is not correct." }, { status: 401 });
  if (login.length > 120 || password.length > 200) return wrong();

  try {
    await connectDB();
    const attempt = await takeAttempt(req, "login", ADDRESS_MAX, ADDRESS_WINDOW_MS);
    if (!attempt.ok) {
      return NextResponse.json({ error: "Too many sign-in attempts from this connection. Please try again in 15 minutes." }, { status: 429 });
    }
    const account = await Account.findOne({ login: loginKey(login) });
    if (account && isPortalLocked(account)) {
      return NextResponse.json({ error: lockedText(account.lockUntil!) }, { status: 429 });
    }
    const ok = account ? await bcrypt.compare(password, account.passwordHash) : await bcrypt.compare(password, DUMMY_HASH);
    if (!account || !ok) {
      const lock = account && (await recordPortalFailure(account));
      return lock ? NextResponse.json({ error: lockedText(lock) }, { status: 429 }) : wrong();
    }
    await attempt.refund();
    if (account.disabled) {
      return NextResponse.json({ error: "This login has been turned off. Please contact the Chamber office." }, { status: 403 });
    }
    account.failedLogins = 0;
    account.lockUntil = undefined;
    account.lastLoginAt = new Date();
    await account.save();
    await startPortalSession(account, body?.keep === true);
    return NextResponse.json({ ok: true, mustChangePassword: account.mustChangePassword });
  } catch (err) {
    console.error("[POST /api/account/login]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
