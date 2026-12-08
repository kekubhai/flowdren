"use client";
import Link from "next/link";
import { Reveal, Tilt } from "./motion";
import { ArrowUpRight, Lock, ShieldCheck, Layers, Activity } from "lucide-react";

export default function BentoGrid() {
  return (
    <section id="architecture" className="relative w-full bg-black py-20 md:py-28 border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-5 md:px-[35px]">
        {/* Section Header */}
        <Reveal variant="rise" className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#AFDDFF] mb-3">
              01 // ON-CHAIN ARCHITECTURE
            </p>
            <h2 className="font-graphik text-white font-normal text-[30px] sm:text-[40px] md:text-[48px] leading-[1.05] tracking-[-0.02em]">
              Built for collective capital.
              <br />
              <span className="text-white/50">Enforced by Solana.</span>
            </h2>
          </div>
          <p className="font-manrope text-white/60 text-[14px] leading-[1.6] max-w-[380px]">
            Every vault, approval vote, and prediction-market position lives in deterministic PDAs. No off-chain multisig server can override quorum rules.
          </p>
        </Reveal>

        {/* 12-Column Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:auto-rows-[230px] [perspective:1400px]">
          {/* Bento 1: Wide + Tall Featured Card (7 cols x 2 rows) */}
          <Reveal className="md:col-span-7 md:row-span-2" delay={0}>
          <Tilt className="h-full rounded-[12px]" max={6}>
          <Link
            href="/app/treasury"
            className="group relative h-full w-full min-h-[380px] md:min-h-0 rounded-[12px] border border-white/15 bg-[#040508] overflow-hidden grid grid-cols-1 sm:grid-cols-12 hover:border-[#AFDDFF]/55 transition-colors"
          >
            <div className="relative z-10 sm:col-span-6 p-6 md:p-8 flex flex-col justify-between gap-6">
              <span className="self-start inline-flex items-center gap-2 font-mono text-[11px] text-[#AFDDFF] bg-white/[0.04] border border-[#AFDDFF]/30 px-2.5 py-1 rounded-full">
                <Lock className="w-3 h-3" />
                [ TREASURY_PDA ]
              </span>

              <div>
                <h3 className="font-graphik text-white text-[24px] md:text-[28px] leading-[1.15] mb-3">
                  Program-Owned Vaults &amp; Verifiable Accounting
                </h3>
                <p className="font-manrope text-white/70 text-[13.5px] leading-[1.6]">
                  Deposit USDC into a dedicated PDA vault. Track deposited, reserved, and invested capital on-chain with real-time ledger reconciliation.
                </p>
              </div>
            </div>

            <div className="relative sm:col-span-6 min-h-[220px] sm:min-h-full bg-black flex items-center justify-center p-4 overflow-hidden">
              <img
                src="/Glass%20flower%201.jpeg"
                alt="Crystalline glass flower representing a program-owned Treasury PDA"
                className="w-full h-full max-h-[380px] object-contain object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#040508] to-transparent hidden sm:block" />
              <span className="absolute top-5 right-5 w-9 h-9 rounded-full border border-white/20 bg-black/70 flex items-center justify-center text-white group-hover:bg-[#AFDDFF] group-hover:text-black group-hover:border-[#AFDDFF] transition-colors">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
          </Tilt>
          </Reveal>

          {/* Bento 2: Tall Right Card (5 cols x 2 rows) */}
          <Reveal className="md:col-span-5 md:row-span-2" delay={120}>
          <Tilt className="h-full rounded-[12px]" max={6}>
          <Link
            href="/app/approvals"
            className="group relative h-full w-full min-h-[420px] md:min-h-0 rounded-[12px] border border-white/15 bg-[#040508] overflow-hidden flex flex-col justify-between hover:border-[#AFDDFF]/55 transition-colors"
          >
            <div className="relative z-10 flex items-center justify-between p-6 md:p-7">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[#AFDDFF] bg-black/75 border border-[#AFDDFF]/30 px-2.5 py-1 rounded-full">
                <ShieldCheck className="w-3 h-3" />
                [ APPROVER_QUORUM ]
              </span>
              <span className="w-9 h-9 rounded-full border border-white/20 bg-black/70 flex items-center justify-center text-white group-hover:bg-[#AFDDFF] group-hover:text-black group-hover:border-[#AFDDFF] transition-colors">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>

            <div className="relative flex-1 w-full flex items-center justify-center px-6 overflow-hidden">
              <img
                src="/_%20(84).jpeg"
                alt="Bioluminescent jellyfish representing multi-approver quorum consensus"
                className="w-full h-full max-h-[260px] object-contain object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
            </div>

            <div className="relative z-10 p-6 md:p-7 pt-2 bg-gradient-to-t from-[#040508] via-[#040508]/95 to-transparent">
              <h3 className="font-graphik text-white text-[22px] leading-[1.2] mb-2">
                M-of-N Quorum Before Capital Moves
              </h3>
              <p className="font-manrope text-white/70 text-[13px] leading-[1.55]">
                Register up to 5 approvers and set custom thresholds. Unapproved trades are rejected at the instruction level.
              </p>
            </div>
          </Link>
          </Tilt>
          </Reveal>

          {/* Bento 3: Bottom Left Card (5 cols x 1.5 -> 2 rows on md) */}
          <Reveal className="md:col-span-5 md:row-span-1" delay={200}>
          <Tilt className="h-full rounded-[12px]" max={6}>
          <Link
            href="/app/markets"
            className="group relative h-full w-full min-h-[240px] md:min-h-0 rounded-[12px] border border-white/15 bg-[#040508] overflow-hidden grid grid-cols-12 hover:border-[#AFDDFF]/55 transition-colors"
          >
            <div className="relative z-10 col-span-7 p-6 flex flex-col justify-between gap-3">
              <span className="self-start inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#AFDDFF] bg-white/[0.04] border border-[#AFDDFF]/30 px-2.5 py-1 rounded-full">
                <Layers className="w-3 h-3" />
                [ PREDICT_CPI ]
              </span>
              <div>
                <h3 className="font-graphik text-white text-[19px] leading-[1.2] mb-1.5">
                  Atomic pm-AMM Settlement
                </h3>
                <p className="font-manrope text-white/65 text-[12.5px] leading-[1.5]">
                  Propose YES/NO positions with slippage bounds and settle directly via PREDICT CPI.
                </p>
              </div>
            </div>

            <div className="relative col-span-5 bg-black flex items-center justify-center p-3 overflow-hidden">
              <img
                src="/Instagram.jpeg"
                alt="Luminous crystal lotus representing PREDICT pm-AMM market execution"
                className="w-full h-full max-h-[190px] object-contain object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <span className="absolute top-4 right-4 w-8 h-8 rounded-full border border-white/20 bg-black/70 flex items-center justify-center text-white group-hover:bg-[#AFDDFF] group-hover:text-black group-hover:border-[#AFDDFF] transition-colors">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
          </Tilt>
          </Reveal>

          {/* Bento 4: Bottom Right Card (7 cols x 1 row) */}
          <Reveal className="md:col-span-7 md:row-span-1" delay={300}>
          <Tilt className="h-full rounded-[12px]" max={6}>
          <Link
            href="/app/portfolio"
            className="group relative h-full w-full min-h-[240px] md:min-h-0 rounded-[12px] border border-white/15 bg-[#040508] overflow-hidden grid grid-cols-12 hover:border-[#AFDDFF]/55 transition-colors"
          >
            <div className="relative z-10 col-span-7 sm:col-span-8 p-6 flex flex-col justify-between gap-3">
              <span className="self-start inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#AFDDFF] bg-white/[0.04] border border-[#AFDDFF]/30 px-2.5 py-1 rounded-full">
                <Activity className="w-3 h-3" />
                [ STREAMS &amp; REDEMPTIONS ]
              </span>
              <div className="max-w-[420px]">
                <h3 className="font-graphik text-white text-[20px] leading-[1.2] mb-1.5">
                  Streams, Payouts &amp; Position Redemption
                </h3>
                <p className="font-manrope text-white/65 text-[12.5px] leading-[1.5]">
                  Stream contributor compensation, gate large one-time payouts behind approvals, and redeem resolved outcome tokens back into the vault.
                </p>
              </div>
            </div>

            <div className="relative col-span-5 sm:col-span-4 bg-black flex items-center justify-center p-3 overflow-hidden">
              <img
                src="/_%20(83).jpeg"
                alt="Iridescent jellyfish representing continuous payment streams and redemptions"
                className="w-full h-full max-h-[195px] object-contain object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <span className="absolute top-4 right-4 w-8 h-8 rounded-full border border-white/20 bg-black/70 flex items-center justify-center text-white group-hover:bg-[#AFDDFF] group-hover:text-black group-hover:border-[#AFDDFF] transition-colors">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
          </Tilt>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
