"use client";
import { useState } from "react";
import Link from "next/link";
import { Pause, Play, ArrowUpRight } from "lucide-react";
import { Reveal, Tilt } from "./motion";

type PrimitiveCard = {
  code: string;
  title: string;
  tag: string;
  desc: string;
  image: string;
  href: string;
};

const CARDS: PrimitiveCard[] = [
  {
    code: "IX_01",
    title: "initialize_vault",
    tag: "PDA_SEED: [vault, authority]",
    desc: "Creates an isolated treasury state account and program-owned USDC token account.",
    image: "/Glass%20flower%201.jpeg",
    href: "/app/treasury",
  },
  {
    code: "IX_02",
    title: "create_trade_proposal",
    tag: "PM_AMM // LIMIT_GUARD",
    desc: "Proposes a YES/NO trade with a minimum output and expiry; buy proposals reserve their USDC up front.",
    image: "/Instagram.jpeg",
    href: "/app/proposals",
  },
  {
    code: "IX_03",
    title: "approve_trade",
    tag: "M_OF_N_QUORUM",
    desc: "Records an on-chain signature from a registered approver toward the execution threshold.",
    image: "/_%20(83).jpeg",
    href: "/app/approvals",
  },
  {
    code: "IX_04",
    title: "execute_trade",
    tag: "ATOMIC_CPI_SETTLE",
    desc: "Invokes PREDICT pm-AMM via CPI once quorum is reached and mints outcome tokens to the vault.",
    image: "/_%20(84).jpeg",
    href: "/app/markets",
  },
  {
    code: "IX_05",
    title: "create_stream",
    tag: "RATE_PER_SECOND",
    desc: "Allocates bounded USDC compensation streams that recipients can withdraw as time accrues.",
    image: "/Glass%20flower%201.jpeg",
    href: "/app/treasury",
  },
  {
    code: "IX_06",
    title: "settle_position",
    tag: "SETTLEMENT_RETURN",
    desc: "Burns winning outcome tokens after market resolution and returns USDC to the treasury.",
    image: "/Instagram.jpeg",
    href: "/app/portfolio",
  },
];

function CardTrack({ items, hidden = false }: { items: PrimitiveCard[]; hidden?: boolean }) {
  return (
    <div className="flex items-stretch gap-5 pr-5 py-6 shrink-0" aria-hidden={hidden || undefined}>
      {items.map((card, i) => (
        <Tilt key={`${card.code}-${i}`} className="shrink-0 rounded-[6px]" max={9} scale={1.04}>
        <Link
          href={card.href}
          tabIndex={hidden ? -1 : undefined}
          className="group relative w-[300px] sm:w-[340px] h-full rounded-[6px] border border-white/15 bg-[#080a0f] overflow-hidden flex flex-col justify-between hover:border-[#AFDDFF]/60 transition-colors"
        >
          <div className="relative h-[170px] w-full overflow-hidden border-b border-white/10">
            <img
              src={card.image}
              alt={hidden ? "" : card.title}
              className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-transparent to-black/30" />
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
              <span className="font-mono text-[11px] bg-black/80 border border-white/20 text-[#AFDDFF] px-2 py-0.5 rounded-[3px]">
                {card.code}
              </span>
              <ArrowUpRight className="w-4 h-4 text-white/70 group-hover:text-[#AFDDFF] transition-colors" />
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <p className="font-mono text-[10.5px] text-white/45 tracking-wider mb-1">{card.tag}</p>
              <h3 className="font-mono text-[16px] text-white font-medium group-hover:text-[#AFDDFF] transition-colors">
                {card.title}()
              </h3>
            </div>
            <p className="font-manrope text-white/65 text-[13px] leading-[1.55]">{card.desc}</p>
          </div>
        </Link>
        </Tilt>
      ))}
    </div>
  );
}

export default function MovingCards() {
  const [paused, setPaused] = useState(false);

  return (
    <section className="relative w-full bg-[#030406] py-20 md:py-24 border-b border-white/10 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-5 md:px-[35px] mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#AFDDFF] mb-3">
            03 // PROTOCOL PRIMITIVES
          </p>
          <h2 className="font-graphik text-white font-normal text-[28px] sm:text-[36px] leading-[1.1] tracking-[-0.02em]">
            Every instruction, auditable on-chain.
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play moving cards" : "Pause moving cards"}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] border border-white/20 bg-white/[0.04] hover:border-[#AFDDFF] hover:text-[#AFDDFF] text-white font-mono text-[11.5px] transition-colors"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{paused ? "RESUME_STREAM" : "PAUSE_STREAM"}</span>
        </button>
      </div>

      {/* Left-to-Right Moving Card Track */}
      <Reveal variant="zoom" className="relative w-full overflow-hidden marquee-hover-pause">
        <div className={`marquee-track-ltr ${paused ? "marquee-paused" : ""}`}>
          <CardTrack items={CARDS} />
          <CardTrack items={CARDS} hidden />
        </div>
      </Reveal>
    </section>
  );
}
