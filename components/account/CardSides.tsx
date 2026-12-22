"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

/** Front and back of the member's card, drawn on request; a spinner shows until each arrives. */
export default function CardSides({ memberId }: { memberId: string }) {
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  return (
    <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
      {(["front", "back"] as const).map((side) => (
        <figure key={side}>
          <div className="relative aspect-[85.6/54] rounded-2xl overflow-hidden bg-white ring-1 ring-line shadow-[0_20px_40px_-24px_rgba(16,59,43,0.55)]">
            {!loaded[side] && (
              <span className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted">
                <Loader2 size={16} className="animate-spin" aria-hidden /> Loading {side}...
              </span>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn per member on request */}
            <img src={`/api/cards/${memberId}?side=${side}&view=1`} alt={`Card ${side}`}
              onLoad={() => setLoaded((l) => ({ ...l, [side]: true }))}
              className={`relative w-full h-full object-cover transition-opacity ${loaded[side] ? "opacity-100" : "opacity-0"}`} />
          </div>
          <figcaption className="mt-2 text-center text-xs font-semibold uppercase tracking-[0.14em] text-muted">{side}</figcaption>
        </figure>
      ))}
    </div>
  );
}
