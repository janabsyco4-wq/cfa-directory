import { NextResponse } from "next/server";
import { currentAccount, touchPortalSession } from "@/lib/portal";

// POST /api/account/session — keep-alive while a member is using an open page.
export async function POST() {
  if (!(await currentAccount())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  await touchPortalSession();
  return NextResponse.json({ ok: true });
}
