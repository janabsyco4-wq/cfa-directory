// The member portal's session cookie and its time limits. Shared by middleware and route
// handlers, so no server-only imports here.

const MINUTE = 60 * 1000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

/** Signed in normally: ends with the browser, after 30 idle minutes, or after 12 hours. */
export const PORTAL_IDLE_MS = 30 * MINUTE;
export const PORTAL_MAX_MS = 12 * HOUR;
/** "Keep me signed in" on the member's own phone. */
export const PORTAL_KEEP_IDLE_MS = 14 * DAY;
export const PORTAL_KEEP_MAX_MS = 30 * DAY;
/** Signed in with the office password: only long enough to choose their own. */
export const PORTAL_SETUP_MS = 20 * MINUTE;
export const PORTAL_REFRESH_MS = MINUTE; // how often activity re-saves the cookie

export interface PortalSession {
  accountId?: string;
  sessionVersion?: number;
  loginAt?: number;
  lastSeen?: number;
  keep?: boolean;
  setup?: boolean;
}

export const PORTAL_COOKIE = "cfa_portal_session";
/** Tells the public header to show "My account" and "Logout". Readable by scripts; proves nothing. */
export const PORTAL_HINT = "cfa_member";

export function portalSessionOptions(keep = false) {
  return {
    password: process.env.SESSION_SECRET as string,
    cookieName: PORTAL_COOKIE,
    ttl: PORTAL_KEEP_MAX_MS / 1000,
    cookieOptions: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      // Without a maxAge the cookie goes when the browser closes. portalExpiry() enforces the rest.
      maxAge: keep ? PORTAL_KEEP_MAX_MS / 1000 : undefined,
    },
  };
}

export function portalExpiry(s: PortalSession, now = Date.now()): "idle" | "expired" | null {
  if (!s.loginAt || !s.lastSeen) return "expired";
  const max = s.setup ? PORTAL_SETUP_MS : s.keep ? PORTAL_KEEP_MAX_MS : PORTAL_MAX_MS;
  if (now - s.loginAt > max) return "expired";
  if (now - s.lastSeen > (s.keep ? PORTAL_KEEP_IDLE_MS : PORTAL_IDLE_MS)) return "idle";
  return null;
}
