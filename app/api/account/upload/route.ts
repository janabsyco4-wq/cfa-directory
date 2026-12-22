import { NextResponse } from "next/server";
import { getPhotoUploadSignature, isCloudinaryConfigured } from "@/lib/cloudinary";
import { currentAccount } from "@/lib/portal";

// POST /api/account/upload — lets a signed-in member upload a new photo straight to Cloudinary.
// Photos only, into the members' folder; nothing changes until /api/account/photo saves it.
export async function POST() {
  const account = await currentAccount();
  if (!account || account.kind !== "member" || account.mustChangePassword) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ error: "Photo upload is not available right now. Please contact the Chamber office." }, { status: 503 });
  }
  return NextResponse.json(getPhotoUploadSignature("photo"), { headers: { "Cache-Control": "no-store" } });
}
