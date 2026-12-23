// Limits how often one internet address may try something. Server-only.

import { createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import RateLimit from "@/models/RateLimit";

/** The visitor's address as set by Vercel, stored only as a keyed hash. */
function visitor(req: NextRequest) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  return createHmac("sha256", process.env.SESSION_SECRET as string).update(ip).digest("base64url").slice(0, 24);
}

/**
 * Counts one attempt and says whether it is within the limit. Counting comes first, so many
 * requests sent at once cannot slip through. `refund` takes the attempt back (a correct sign-in).
 * Whole offices and mobile networks share one address, so keep limits generous.
 */
export async function takeAttempt(req: NextRequest, action: string, max: number, windowMs: number) {
  await connectDB();
  const slot = Math.floor(Date.now() / windowMs);
  const _id = `${action}:${visitor(req)}:${slot}`;
  const add = (n: number) => RateLimit.findOneAndUpdate(
    { _id },
    { $inc: { n }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowMs) } },
    { upsert: true, new: true },
  ).lean();
  // Two first attempts at the same moment can both try to insert; the second then updates.
  const row = await add(1).catch((err) => { if (err?.code === 11000) return add(1); throw err; });
  return { ok: (row?.n ?? 1) <= max, refund: async () => { await add(-1); } };
}
