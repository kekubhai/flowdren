"use client";
import { useState } from "react";
import { Pause, Play } from "lucide-react";

const ITEMS_WHITE = [
  "PROGRAM-OWNED TREASURY PDA",
  "MULTI-APPROVER QUORUM",
  "ATOMIC PREDICT CPI",
  "VERIFIABLE ON-CHAIN LEDGER",
  "BOUNDED PAYMENT STREAMS",
  "THRESHOLD-GATED PAYOUTS",
];

const ITEMS_BLACK = [
  "SOLANA SETTLEMENT",
  "ZERO CUSTODIAL BACKDOORS",
  "DETERMINISTIC EXECUTION",
  "PM-AMM LIQUIDITY",
  "REAL-TIME RECONCILIATION",
  "ANCHOR 0.31.1 VERIFIED",
];

function StripItems({ items, dark }: { items: string[]; dark?: boolean }) {
  return (
    <div className="flex items-center shrink-0">
      {items.map((text, idx) => (
        <span key={idx} className="inline-flex items-center">
          <span
            className={`font-manrope font-semibold text-[12px] md:text-[13px] tracking-[0.16em] uppercase px-6 ${
              dark ? "text-white" : "text-black"
            }`}
          >
            {text}
          </span>
          <span className={dark ? "text-[#AFDDFF]" : "text-black/40"} aria-hidden="true">
            ✦
          </span>
        </span>
      ))}
    </div>
  );
}

export default function KineticStrips() {
  const [paused, setPaused] = useState(false);

  return (
    <section className="relative w-full bg-black border-y border-white/15 overflow-hidden" aria-label="Protocol highlights ticker">
      {/* Pause / Play control for WCAG 2.2.2 */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play ticker strips" : "Pause ticker strips"}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] bg-black/90 border border-white/25 text-white hover:border-[#AFDDFF] hover:text-[#AFDDFF] text-[11px] font-mono transition-colors shadow-lg"
        >
          {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          <span className="hidden sm:inline">{paused ? "PLAY" : "PAUSE"}</span>
        </button>
      </div>

      {/* White movable strip (Black text on White) */}
      <div className="w-full bg-white text-black py-3 border-b border-black/15 overflow-hidden marquee-hover-pause">
        <div className={`marquee-track-rtl ${paused ? "marquee-paused" : ""}`}>
          <StripItems items={ITEMS_WHITE} />
          <div aria-hidden="true" className="flex">
            <StripItems items={ITEMS_WHITE} />
          </div>
        </div>
      </div>

      {/* Black movable strip (White text on Black, opposite direction) */}
      <div className="w-full bg-black text-white py-3 overflow-hidden marquee-hover-pause">
        <div className={`marquee-track-ltr ${paused ? "marquee-paused" : ""}`}>
          <StripItems items={ITEMS_BLACK} dark />
          <div aria-hidden="true" className="flex">
            <StripItems items={ITEMS_BLACK} dark />
          </div>
        </div>
      </div>
    </section>
  );
}
