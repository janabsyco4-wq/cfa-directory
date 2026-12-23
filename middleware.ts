import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { ACTIVITY_REFRESH_MS, sessionExpiry, sessionOptions, type SessionData } from "@/lib/sessionConfig";
import { PORTAL_COOKIE, PORTAL_HINT, PORTAL_REFRESH_MS, portalExpiry, portalSessionOptions, type PortalSession } from "@/lib/portalConfig";

// Admin and member account pages must never be cached (Back after logout), framed, or indexed.
function harden(res: NextResponse) {
  res.headers.set("Cache-Control", "no-store, max-age=0");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "same-origin");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

function toLogin(req: NextRequest, reason?: string) {
  const url = new URL("/admin/login", req.url);
  if (reason) url.searchParams.set("reason", reason);
  const res = NextResponse.redirect(url);
  res.cookies.set(sessionOptions.cookieName, "", { path: "/", maxAge: 0 });
  return harden(res);
}

/** Another website must not be able to send requests in a signed-in member's name. */
function fromOtherSite(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return false;
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "cross-site";
  try {
    return new URL(origin).host !== req.headers.get("host");
  } catch {
    return true; // "null": a sandboxed or hidden origin
  }
}

/** Member login page, account pages and their API. */
async function portal(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    if (fromOtherSite(req)) return harden(NextResponse.json({ error: "This request was not allowed." }, { status: 403 }));
    return harden(NextResponse.next());
  }
  const res = NextResponse.next();
  if (pathname === "/login") return harden(res);

  const session = await getIronSession<PortalSession>(req, res, portalSessionOptions());
  const reason = session.accountId ? portalExpiry(session) : null;
  if (!session.accountId || reason) {
    const url = new URL("/login", req.url);
    if (reason) url.searchParams.set("reason", reason);
    const out = NextResponse.redirect(url);
    out.cookies.set(PORTAL_COOKIE, "", { path: "/", maxAge: 0 });
    out.cookies.set(PORTAL_HINT, "", { path: "/", maxAge: 0 });
    return harden(out);
  }
  if (Date.now() - session.lastSeen! > PORTAL_REFRESH_MS) {
    session.lastSeen = Date.now();
    session.updateConfig(portalSessionOptions(session.keep && !session.setup));
    await session.save();
  }
  return harden(res);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/admin")) return portal(req);
  const res = NextResponse.next();
  // Public admin pages: sign-in and owner password reset.
  if (pathname === "/admin/login" || pathname === "/admin/reset") return harden(res);

  const session = await getIronSession<SessionData>(req, res, sessionOptions);
  // Sessions from before admins moved into the database carry no userId; send them to sign in again.
  if (!session.isLoggedIn || !session.userId) return toLogin(req);

  const reason = sessionExpiry(session);
  if (reason) return toLogin(req, reason);

  if (Date.now() - session.lastSeen! > ACTIVITY_REFRESH_MS) {
    session.lastSeen = Date.now();
    await session.save();
  }
  return harden(res);
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/login", "/api/account/:path*"],
};
