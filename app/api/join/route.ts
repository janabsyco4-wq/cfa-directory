import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { applicationNumber, parseApplication } from "@/lib/applications";
import { takeAttempt } from "@/lib/rateLimit";
import Application from "@/models/Application";

// POST /api/join — a membership application from the website's "Become a member" form.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  // Hidden field that people never fill; form-filling robots do.
  if (body && typeof body === "object" && (body as { website?: string }).website) {
    return NextResponse.json({ ok: true, appNo: "APP-0000" });
  }
  const parsed = parseApplication(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    await connectDB();
    if (!(await takeAttempt(req, "join", 30, 60 * 60 * 1000)).ok) {
      return NextResponse.json({ error: "Too many applications from this connection. Please try again in an hour." }, { status: 429 });
    }
    // Same CNIC with an application still waiting: point them to it instead of a second one.
    const waiting = await Application.findOne({ cnic: String(parsed.data.cnic), status: "new" }).select("appNo").lean();
    if (waiting) {
      return NextResponse.json({ error: `An application with this CNIC is already waiting for review (${waiting.appNo}). The Chamber office will contact you.` }, { status: 409 });
    }
    const year = new Date().getFullYear();
    let n = (await Application.countDocuments({ appNo: { $regex: `^APP-${year}-` } })) + 1;
    for (let tries = 0; tries < 5; tries++, n++) {
      try {
        const app = await Application.create({ ...parsed.data, appNo: applicationNumber(year, n) });
        return NextResponse.json({ ok: true, appNo: app.appNo }, { status: 201 });
      } catch (err) {
        if ((err as { code?: number }).code !== 11000) throw err;
      }
    }
    throw new Error("could not number the application");
  } catch (err) {
    console.error("[POST /api/join]", err);
    return NextResponse.json({ error: "Your application could not be sent. Please try again in a minute." }, { status: 500 });
  }
}
