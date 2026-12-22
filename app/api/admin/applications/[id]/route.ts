import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin";
import Application from "@/models/Application";

// PATCH /api/admin/applications/:id — { status: "rejected" | "new", note }: reject an application
// (or put it back to waiting). Approving happens by adding the member, which links it.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { status?: string; note?: string };
  const update: Record<string, unknown> = {};
  if (typeof body.note === "string") update.adminNote = body.note.trim().slice(0, 1000);
  if (body.status === "rejected" || body.status === "new") {
    update.status = body.status;
    update.reviewedBy = admin.name || admin.login;
    update.reviewedAt = new Date();
  }
  await connectDB();
  const app = await Application.findOneAndUpdate({ _id: id, status: { $ne: "approved" } }, { $set: update }, { new: true }).lean();
  if (!app) return NextResponse.json({ error: "This application was not found, or it is already approved." }, { status: 404 });
  return NextResponse.json({ ok: true, status: app.status });
}
