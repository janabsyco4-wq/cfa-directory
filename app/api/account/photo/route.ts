import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { revalidateMemberPages } from "@/lib/members";
import { normalizeFrame } from "@/lib/photoFrame";
import { currentAccount } from "@/lib/portal";
import Member from "@/models/Member";

/** Only pictures this site uploaded to the members' folder in our own Cloudinary account. */
function isOurPhoto(url: string) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud) return false;
  return url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) && /\/cfa-members\/member_[0-9a-f-]+\.[a-z]+$/i.test(url);
}

// POST /api/account/photo — { photo?, photoFrame }: the member changes their own picture or
// how it is framed. It shows on their card, certificate page and directory profile.
export async function POST(req: NextRequest) {
  const account = await currentAccount();
  if (!account || account.kind !== "member" || !account.member || account.mustChangePassword) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { photo?: unknown; photoFrame?: unknown } | null;
  const update: Record<string, unknown> = { photoFrame: normalizeFrame((body?.photoFrame ?? null) as never) };
  if (body?.photo !== undefined) {
    if (typeof body.photo !== "string" || !isOurPhoto(body.photo)) {
      return NextResponse.json({ error: "That picture could not be used. Please upload it again." }, { status: 400 });
    }
    update.photo = body.photo;
  }
  try {
    await connectDB();
    const m = await Member.findByIdAndUpdate(account.member, { $set: update }, { new: true }).select("photo").lean();
    if (!m) return NextResponse.json({ error: "Your member record was not found." }, { status: 404 });
    if (!m.photo) return NextResponse.json({ error: "Upload a picture first." }, { status: 400 });
    revalidateMemberPages(String(account.member));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/account/photo]", err);
    return NextResponse.json({ error: "The picture could not be saved. Please try again." }, { status: 500 });
  }
}
