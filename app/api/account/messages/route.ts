import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId, Types } from "mongoose";
import { currentAccount } from "@/lib/portal";
import Account from "@/models/Account";

// POST /api/account/messages — { read: id | "all" }: marks inbox messages as read.
export async function POST(req: NextRequest) {
  const account = await currentAccount();
  if (!account) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { read?: unknown; ids?: unknown } | null;
  const ids = (Array.isArray(body?.ids) ? body.ids : [body?.read])
    .filter((v): v is string => typeof v === "string" && isValidObjectId(v))
    .slice(0, 200)
    .map((v) => new Types.ObjectId(v));
  if (!ids.length) return NextResponse.json({ error: "Nothing to mark." }, { status: 400 });
  await Account.updateOne({ _id: account._id }, { $addToSet: { readMessages: { $each: ids } } });
  return NextResponse.json({ ok: true });
}
