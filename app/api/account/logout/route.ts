import { NextRequest, NextResponse } from "next/server";
import { currentAccount, endPortalSession } from "@/lib/portal";
import Account from "@/models/Account";

// POST /api/account/logout — { all?: true }: sign out of the member portal on this device, or on every device.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { all?: unknown } | null;
  if (body?.all === true) {
    try {
      const account = await currentAccount();
      if (account) await Account.updateOne({ _id: account._id }, { $inc: { sessionVersion: 1 } });
    } catch (err) {
      console.error("[POST /api/account/logout]", err);
      return NextResponse.json({ error: "Could not sign out everywhere. Please try again." }, { status: 500 });
    }
  }
  await endPortalSession();
  return NextResponse.json({ ok: true });
}
