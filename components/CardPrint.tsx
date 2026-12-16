"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Printer } from "lucide-react";

type Paper = "card" | "a4";

// CR80, the size of an ATM card.
const CARD_W_MM = 85.6;
const CARD_H_MM = 54;

/**
 * Both sides of a member's card, ready to print. "Card printer" gives one page per side at
 * exactly ATM-card size with no margin, for PVC card printers. "A4 paper" puts both sides on
 * one sheet at the same size, to cut out. Opens the print dialog once both sides have loaded.
 */
export default function CardPrint({ memberId, label }: { memberId: string; label: string }) {
  const [paper, setPaper] = useState<Paper>("card");
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const printed = useRef(false);
  const ready = loaded >= 2;

  useEffect(() => {
    if (!ready || printed.current) return;
    printed.current = true;
    const t = setTimeout(() => window.print(), 300);
    return () => clearTimeout(t);
  }, [ready]);

  const pageCss = paper === "card"
    ? `@page { size: ${CARD_W_MM}mm ${CARD_H_MM}mm; margin: 0; }
       .print-sheet { gap: 0 !important; padding: 0 !important; }
       .print-side { break-after: page; page-break-after: always; }
       .print-side:last-child { break-after: auto; page-break-after: auto; }`
    : `@page { size: A4 portrait; margin: 15mm; }
       .print-sheet { gap: 10mm !important; padding: 0 !important; }
       .print-side img { outline: 0.2mm solid #999; }`;

  return (
    <main className="min-h-dvh bg-gray-100 text-gray-900">
      <style>{`
        .print-side img { display: block; width: ${CARD_W_MM}mm; height: ${CARD_H_MM}mm; }
        @media print {
          ${pageCss}
          html, body, main { background: #fff !important; min-height: 0 !important; }
          .no-print { display: none !important; }
          .print-sheet { display: flex; flex-direction: column; align-items: center; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <div className="no-print mx-auto max-w-xl px-4 pt-6 pb-4 space-y-4">
        <div>
          <h1 className="text-lg font-bold">Print membership card</h1>
          <p className="text-sm text-gray-600">{label}</p>
        </div>

        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Paper</legend>
          {([
            ["card", "Card printer", "85.6 × 54 mm, one side per page"],
            ["a4", "A4 paper", "Both sides on one sheet, to cut out"],
          ] as const).map(([value, title, hint]) => (
            <label key={value}
              className={`cursor-pointer rounded-xl border p-3 text-sm ${paper === value ? "border-green-600 bg-green-50" : "border-gray-300 bg-white"}`}>
              <input type="radio" name="paper" value={value} checked={paper === value} onChange={() => setPaper(value)} className="sr-only" />
              <span className="block font-semibold">{title}</span>
              <span className="block text-xs text-gray-600">{hint}</span>
            </label>
          ))}
        </fieldset>

        <button type="button" onClick={() => window.print()} disabled={!ready}
          className="w-full inline-flex items-center justify-center gap-2 min-h-12 rounded-xl bg-green-700 text-white font-semibold disabled:opacity-60">
          {ready ? <Printer size={18} aria-hidden /> : <Loader2 size={18} className="animate-spin" aria-hidden />}
          {ready ? "Print" : "Preparing card..."}
        </button>
        {failed && <p role="alert" className="text-sm font-semibold text-red-700">The card could not be loaded. Refresh the page to try again.</p>}
        <p className="text-xs text-gray-600">
          In the print window, keep the scale at 100% (Actual size) and turn off headers and footers, so the card prints at exactly ATM-card size.
        </p>
      </div>

      <div className="print-sheet flex flex-col items-center gap-6 px-4 pb-10">
        {(["front", "back"] as const).map((side) => (
          <div key={side} className="print-side">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/cards/${memberId}?side=${side}&view=1`} alt={`Card ${side}`}
              onLoad={() => setLoaded((n) => n + 1)} onError={() => setFailed(true)} />
          </div>
        ))}
      </div>
    </main>
  );
}
