// Chamber notifications (appointments to a post for a period). Shared by the admin form,
// the verification page and the renderer, so nothing here touches the server.

export const HONORIFICS = ["Mr.", "Mrs.", "Ms.", "Dr.", "Engr.", "Ch."] as const;
export const RELATIONS = ["S/O", "D/O", "W/O"] as const;
export type Relation = (typeof RELATIONS)[number];

export interface NotificationRecord {
  id: string;
  number: string;
  honorific: string;
  relation: Relation;
  relativeName: string;
  post: string;
  unit: string;
  from: string; // ISO
  to: string; // ISO
  issuedAt: string; // ISO
}

/** Fields an admin fills in to issue one. */
export interface NotificationInput {
  honorific: string;
  relation: Relation;
  relativeName: string;
  post: string;
  unit: string;
  from: string; // yyyy-mm-dd
  to: string; // yyyy-mm-dd
}

export type NotificationState = "upcoming" | "in-force" | "ended";

/** The membership's last day as yyyy-mm-dd (the day the admin form shows), or null if it has none. */
export function expiryDay(expiry?: string | Date | null) {
  if (!expiry) return null;
  const d = new Date(expiry);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/** 31 December of the year the date falls in, in Pakistan, as yyyy-mm-dd. */
export function yearEnd(date: string | Date | number = Date.now()) {
  return `${new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }).slice(0, 4)}-12-31`;
}

/**
 * The day a notification runs to: always the membership's expiry, or, for a member without
 * one, the end of the year it is issued in.
 */
export function notificationLimit(expiry?: string | Date | null, issuedAt: string | Date | number = Date.now()) {
  return expiryDay(expiry) ?? yearEnd(issuedAt);
}

/** Calendar day in Pakistan as yyyy-mm-dd. */
const pkDay = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

/**
 * In force for whole calendar days in Pakistan, from the start day through the end day.
 * (Dates are stored at noon UTC, so their UTC day is the calendar day.)
 */
export function notificationState(n: { from: string | Date; to: string | Date }, now = Date.now()): NotificationState {
  const today = pkDay(now);
  if (new Date(n.from).toISOString().slice(0, 10) > today) return "upcoming";
  return new Date(n.to).toISOString().slice(0, 10) < today ? "ended" : "in-force";
}

export const STATE_LABEL: Record<NotificationState, string> = {
  upcoming: "Starts soon",
  "in-force": "In force",
  ended: "Period ended",
};

// A title already written into the name ("Dr. Raja Iftikhar", "Conl. (R) Shaukat", "Mian Ashfaq",
// "Ch Aftab", "Syed Waqar"): no "Mr." in front.
const NAME_TITLE = new RegExp(
  "^(dr|engr|prof|col|conl|lt|maj|capt|brig|gen|mr|mrs|ms|miss|hafiz|justice" +
    "|mian|ch|chaudhry|chaudhary|choudhry|chohdry|malik|rana|raja|rao|syed|sayed|sheikh|shaikh" +
    "|haji|sardar|pir|makhdoom|khawaja|khwaja|nawab|mir)\\b\\.?",
  "i",
);
export const nameHasTitle = (name: string) => NAME_TITLE.test(name.trim());

/** The salutation in front of the name: none if the name carries a title, "Ms." for women, else "Mr.". */
export function suggestedHonorific(name: string, category?: string) {
  if (nameHasTitle(name)) return "";
  return category === "Women" ? "Ms." : "Mr.";
}

/** Women members are daughters (or wives) of; everyone else a son of. */
export const suggestedRelation = (category?: string): Relation => (category === "Women" ? "D/O" : "S/O");

// Where the area begins in a post written without a comma: "President Tehsil Pind Dadan Khan".
const AREA_START = /\s+(?=(tehsil|district|distirct|distict|division|region|province|punjab|sindh|balochistan|khyber|k\.?p\.?k|ajk|gilgit|pakistan|federation|food chapter|women wing|student wing|minority wing|rawalpindi|lahore|sargodha|faisalabad|gujranwala|gujrat|multan|sahiwal|sukkur|sukkar|larkana|bahawalpur|dera ghazi khan|hyderabad|karachi|peshawar|quetta|islamabad)\b)/i;

/**
 * Splits the member's post into the post and the Chamber unit it belongs to:
 * "President, District Jhelum" and "President District Jhelum" → President / District Jhelum;
 * "Vice President Jhelum" (the member's district) → Vice President / District Jhelum;
 * a post with no area, like "Executive Member", belongs to the member's district.
 */
export function splitDesignation(designation?: string, district?: string): { post: string; unit: string } {
  // The document already prints "Chamber of Food & Agriculture" before the unit.
  const d = (designation ?? "")
    .replace(/\s+/g, " ")
    .replace(/\s*,?\s*\bchamber of food\s*(&|and)?\s*agriculture\b\s*,?/gi, " ")
    .replace(/^(sr|snr)\s*[,.]\s*/i, "Sr. ")
    .replace(/\s+/g, " ")
    .trim();
  const home = (district ?? "").trim();
  const homeUnit = home ? `District ${home}` : "";
  if (!d || /^(nil+|n\/a|-)$/i.test(d)) return { post: "", unit: homeUnit };
  const done = (post: string, unit: string) => ({ post: post.trim(), unit: unit.trim() });
  // First place an area name starts that isn't inside brackets: "Vice President (Minority Wing) District Sargodha".
  const areaAt = (text: string) => {
    const re = new RegExp(AREA_START.source, "gi");
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const before = text.slice(0, m.index);
      if (m.index > 0 && (before.match(/\(/g) ?? []).length === (before.match(/\)/g) ?? []).length) return m.index;
    }
    return -1;
  };
  const comma = d.indexOf(",");
  if (comma > 0) {
    // "Joint Secretary Tehsil Deena, District Jhelum" → Joint Secretary / Tehsil Deena, District Jhelum
    const head = d.slice(0, comma), at = areaAt(head);
    return at > 0 ? done(head.slice(0, at), `${head.slice(at).trim()}, ${d.slice(comma + 1).trim()}`) : done(head, d.slice(comma + 1));
  }
  const at = areaAt(d);
  if (at > 0) return done(d.slice(0, at), d.slice(at));
  if (home && new RegExp(`\\s+${home.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i").test(d)) {
    return done(d.slice(0, d.length - home.length), homeUnit);
  }
  return done(d, homeUnit);
}

/** Daughters and wives are "she"; everyone else "he". */
export function pronouns(relation: string) {
  return relation === "S/O" ? { subject: "He", possessive: "his" } : { subject: "She", possessive: "her" };
}

/** A notification as stored on the member document. */
interface StoredNotification {
  _id: unknown;
  number: string;
  honorific?: string;
  relation?: string;
  relativeName?: string;
  post: string;
  unit?: string;
  from: Date | string;
  to: Date | string;
  issuedAt: Date | string;
}

/**
 * A notification as shown and printed. It runs until the membership expires (or, without an
 * expiry date, to the end of the year it was issued in), whatever end date was stored, so the
 * document, the verification page and the admin list all carry the membership's own date and
 * follow it when the membership is renewed.
 */
export function toNotificationRecord(n: StoredNotification, expiry?: string | Date | null): NotificationRecord {
  const from = new Date(n.from).getTime();
  const to = Math.max(from, new Date(`${notificationLimit(expiry, n.issuedAt)}T12:00:00Z`).getTime());
  return {
    id: String(n._id),
    number: n.number,
    honorific: n.honorific ?? "",
    relation: (RELATIONS as readonly string[]).includes(n.relation ?? "") ? (n.relation as Relation) : "S/O",
    relativeName: n.relativeName ?? "",
    post: n.post,
    unit: n.unit ?? "",
    from: new Date(n.from).toISOString(),
    to: new Date(to).toISOString(),
    issuedAt: new Date(n.issuedAt).toISOString(),
  };
}

/** Newest first; `expiry` is the member's expiry date (see toNotificationRecord). */
export function notificationList(list: StoredNotification[] | null | undefined, expiry: string | Date | null | undefined) {
  return (list ?? []).map((n) => toNotificationRecord(n, expiry)).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

/** "CFAP/NTF/2026/0007" */
export function notificationNumber(year: number, seq: number) {
  return `CFAP/NTF/${year}/${String(seq).padStart(4, "0")}`;
}
