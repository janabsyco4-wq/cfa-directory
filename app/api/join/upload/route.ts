import { NextRequest, NextResponse } from "next/server";
import { getPhotoUploadSignature, isCloudinaryConfigured } from "@/lib/cloudinary";

// POST /api/join/upload — { kind: "photo" | "application" }: lets someone filling in the
// membership form upload their photo, payment slip or papers straight to Cloudinary.
export async function POST(req: NextRequest) {
  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ error: "Uploads are not available right now. Please email your form to the Chamber." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const kind = body?.kind === "photo" ? "photo" : "application";
  return NextResponse.json(getPhotoUploadSignature(kind), { headers: { "Cache-Control": "no-store" } });
}
