export type CardTier = "gold" | "silver" | "green";

/** Corporate members carry the gold card, Associate and Student members the sea-green one; everyone else gets silver. */
export function cardTier(category?: string): CardTier {
  if (category === "Corporate") return "gold";
  if (category === "Associate" || category === "Student") return "green";
  return "silver";
}

export const TIER_LABEL: Record<CardTier, string> = { gold: "Gold", silver: "Silver", green: "Sea green" };

/** Badge colours for each card in the admin lists. */
export const TIER_BADGE: Record<CardTier, string> = {
  gold: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  silver: "bg-gray-700/40 text-gray-300 border-gray-600",
  green: "bg-teal-500/10 text-teal-300 border-teal-500/20",
};
