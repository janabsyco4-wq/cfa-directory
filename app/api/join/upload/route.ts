import { NextRequest, NextResponse } from "next/server";
import { takeAttempt } from "@/lib/rateLimit";
import { getPhotoUploadSignature, isCloudinaryConfigured } from "@/lib/cloudinary";

// POST /api/join/upload — { kind: "photo" | "application" }: lets someone filling in the
// membership form upload their photo, payment slip or papers straight to Cloudinary.
export async function POST(req: NextRequest) {
  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ error: "Uploads are not available right now. Please email your form to the Chamber." }, { status: 503 });
  }
  // Open to the public, so one address cannot fill the storage.
  const ok = await takeAttempt(req, "join-upload", 300, 60 * 60 * 1000).then((a) => a.ok, (err) => { console.error("[join upload limit]", err); return false; });
  if (!ok) return NextResponse.json({ error: "Uploads are not available right now. Please try again later." }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const kind = body?.kind === "photo" ? "photo" : "application";
  return NextResponse.json(getPhotoUploadSignature(kind), { headers: { "Cache-Control": "no-store" } });
}
