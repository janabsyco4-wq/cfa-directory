import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { currentAccount, hashPortalPassword, portalPasswordProblem, startPortalSession } from "@/lib/portal";

// POST /api/account/password — { current, next }: the signed-in user chooses a new password.
// Other devices are signed out; this one stays signed in.
export async function POST(req: NextRequest) {
  const account = await currentAccount();
  if (!account) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { current?: unknown; next?: unknown } | null;
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  if (!(await bcrypt.compare(current, account.passwordHash))) {
    return NextResponse.json({ error: "Your current password is not correct." }, { status: 400 });
  }
  const problem = portalPasswordProblem(next);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (next === current) return NextResponse.json({ error: "Choose a password different from the current one." }, { status: 400 });

  account.passwordHash = await hashPortalPassword(next);
  account.mustChangePassword = false;
  account.sessionVersion += 1;
  await account.save();
  await startPortalSession(account);
  return NextResponse.json({ ok: true });
}
