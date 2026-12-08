"use client";
import Link from "next/link";
import { useRef } from "react";
import { Reveal, useScrollProgress } from "./motion";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "../BrandLogo";
import { CLUSTER, FLOWDREN_PROGRAM_ID } from "../../lib/config";

const STEPS = [
  {
    num: "01",
    title: "Initialize & Fund Vault",
    desc: "Authority creates a treasury PDA and deposits USDC. Funds sit in a program-controlled token account, never a personal keypair.",
    href: "/app/treasury",
    cta: "Open Treasury",
  },
  {
    num: "02",
    title: "Propose Market Position",
    desc: "Any member proposes a YES or NO trade on PREDICT with a target amount, slippage limit, and expiration timestamp.",
    href: "/app/markets",
    cta: "Browse Markets",
  },
  {
    num: "03",
    title: "Collect Quorum Approvals",
    desc: "Registered approvers review the rationale and sign on-chain votes. Capital remains locked until the threshold is met.",
    href: "/app/approvals",
    cta: "View Approvals",
  },
  {
    num: "04",
    title: "Atomic CPI & Redemption",
    desc: "Once approved, anyone can trigger execution. Flowdren settles through PREDICT pm-AMM and tracks outcome tokens in Portfolio.",
    href: "/app/portfolio",
    cta: "Inspect Portfolio",
  },
];

const program = FLOWDREN_PROGRAM_ID.toBase58();

export default function ExecutionPipeline() {
  const pipeRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLElement>(null);
  useScrollProgress(pipeRef, "--p", "through");
  useScrollProgress(ctaRef, "--p", "through");

  return (
    <>
      {/* Pipeline Section */}
      <section ref={pipeRef} className="relative w-full bg-black py-20 md:py-28 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 md:px-[35px]">
          <Reveal variant="rise" className="mb-12 md:mb-16 max-w-[620px]">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#AFDDFF] mb-3">
              04 // EXECUTION PIPELINE
            </p>
            <h2 className="font-graphik text-white font-normal text-[30px] sm:text-[40px] leading-[1.08] tracking-[-0.02em]">
              From proposal to settlement in four deterministic steps.
            </h2>
          </Reveal>

          {/* Scroll-driven progress through the four steps */}
          <div className="relative h-[3px] mb-6 bg-white/10 rounded-full overflow-hidden">
            <div className="absolute inset-0 bg-[#AFDDFF] shadow-[0_0_14px_rgba(175,221,255,0.9)] pipe-progress" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/15 rounded-[6px] overflow-hidden [perspective:1200px] divide-y sm:divide-y-0 sm:divide-x divide-white/15 bg-[#06070a]">
            {STEPS.map((s, i) => (
              <Reveal key={s.num} variant="flip" delay={i * 140} className="p-6 md:p-8 flex flex-col justify-between gap-8 hover:bg-white/[0.03] transition-colors">
                <div>
                  <span className="font-mono text-[12px] text-[#AFDDFF] block mb-4">[ {s.num} ]</span>
                  <h3 className="font-graphik text-white text-[20px] leading-[1.2] mb-3">{s.title}</h3>
                  <p className="font-manrope text-white/65 text-[13.5px] leading-[1.6]">{s.desc}</p>
                </div>
                <Link
                  href={s.href}
                  className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#AFDDFF] hover:underline"
                >
                  <span>{s.cta}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section ref={ctaRef} className="relative w-full bg-[#05070a] py-20 md:py-28 border-b border-white/10 overflow-hidden">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            background: "radial-gradient(circle at 50% 50%, rgba(175,221,255,0.22), transparent 60%)",
          }}
        />
        <div className="cta-zoom relative z-10 max-w-[1440px] mx-auto px-5 md:px-[35px] flex flex-col items-start md:items-center md:text-center gap-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#AFDDFF]">
            READY TO GOVERN ON-CHAIN
          </p>
          <h2 className="font-graphik text-white font-normal text-[34px] sm:text-[48px] md:text-[56px] leading-[1.05] tracking-[-0.02em] max-w-[720px]">
            Turn treasury capital into verifiable conviction.
          </h2>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/app"
              className="btn-magnet bg-[#AFDDFF] hover:bg-[#d1ecff] text-black font-manrope font-semibold text-[13px] uppercase tracking-wider px-6 py-3.5 rounded-[4px] inline-flex items-center gap-2 transition-colors"
            >
              <span>Launch Treasury App</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              href="/app/settings"
              className="border border-white/20 hover:border-[#AFDDFF]/60 text-white hover:text-[#AFDDFF] font-manrope text-[13px] uppercase tracking-wider px-6 py-3.5 rounded-[4px] transition-colors"
            >
              Configure Governance
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full bg-black py-12">
        <div className="max-w-[1440px] mx-auto px-5 md:px-[35px] flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex flex-col gap-2">
            <BrandLogo href="/" subtitle="TREASURY" compact />
            <p className="font-mono text-[11.5px] text-white/45">
              PROGRAM_ID: {program} · CLUSTER: {CLUSTER.toUpperCase()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-manrope text-[13px] text-white/70">
            <Link href="/app" className="hover:text-[#AFDDFF] transition-colors">Overview</Link>
            <Link href="/app/treasury" className="hover:text-[#AFDDFF] transition-colors">Treasury</Link>
            <Link href="/app/markets" className="hover:text-[#AFDDFF] transition-colors">Markets</Link>
            <Link href="/app/proposals" className="hover:text-[#AFDDFF] transition-colors">Proposals</Link>
            <Link href="/app/approvals" className="hover:text-[#AFDDFF] transition-colors">Approvals</Link>
            <Link href="/app/settings" className="hover:text-[#AFDDFF] transition-colors">Settings</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
