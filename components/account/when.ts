const PK = "Asia/Karachi";

export const day = (iso?: string | Date | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: PK }) : "";

const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: PK });

/** "Today, 3:40 pm", "Yesterday", "Mon", or "12 Dec 2026" for older ones. */
export function shortWhen(iso: string) {
  const d = new Date(iso), now = new Date();
  const days = Math.round((Date.parse(ymd(now)) - Date.parse(ymd(d))) / 86400000);
  if (days === 0) return d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: PK });
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString("en-GB", { weekday: "long", timeZone: PK });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: PK });
}

export const fullWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: PK });

/** Whole days from today to the given date in Pakistan time; negative once it has passed. */
export function daysUntil(iso?: string | null) {
  if (!iso) return null;
  return Math.round((Date.parse(ymd(new Date(iso))) - Date.parse(ymd(new Date()))) / 86400000);
}
