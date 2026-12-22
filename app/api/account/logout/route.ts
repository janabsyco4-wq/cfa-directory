import { NextResponse } from "next/server";
import { endPortalSession } from "@/lib/portal";

// POST /api/account/logout — sign out of the member portal on this device.
export async function POST() {
  await endPortalSession();
  return NextResponse.json({ ok: true });
}
