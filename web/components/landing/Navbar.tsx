"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Landmark, Menu, X } from "lucide-react";
import { CLUSTER, FLOWDREN_PROGRAM_ID } from "../../lib/config";
import { BrandLogo } from "../BrandLogo";

const EASE_IO = "ease-[cubic-bezier(0.76,0,0.24,1)]";

const NAV = [
  { number: "01", label: "TREASURY", href: "/app/treasury" },
  { number: "02", label: "MARKETS", href: "/app/markets" },
  { number: "03", label: "PROPOSALS", href: "/app/proposals" },
  { number: "04", label: "GOVERNANCE", href: "/app/settings" },
];

const program = FLOWDREN_PROGRAM_ID.toBase58();
const PROGRAM_SHORT = `${program.slice(0, 4)}...${program.slice(-4)}`;
const NETWORK = CLUSTER === "mainnet-beta" ? "MAINNET" : CLUSTER === "devnet" ? "DEVNET" : "LOCALNET";
const STATUS = CLUSTER === "mainnet-beta" ? "LIVE" : `${NETWORK}_BETA`;

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-[68px] bg-black/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1440px] mx-auto h-full px-5 md:px-[35px] flex items-center justify-between gap-6">
          <div className="flex items-center gap-8 xl:gap-10 min-w-0">
            <BrandLogo href="/" subtitle="TREASURY" />

            <nav className="hidden lg:flex items-center gap-6 xl:gap-8" aria-label="Primary">
              {NAV.map((n) => (
                <Link
                  key={n.number}
                  href={n.href}
                  className="flex items-center gap-1.5 font-manrope text-[12.5px] tracking-wide text-white/80 hover:text-[#AFDDFF] transition-colors whitespace-nowrap"
                >
                  <span className="text-[#AFDDFF]/80 font-mono text-[11px]">{n.number}.</span>
                  <span>{n.label}</span>
                </Link>
              ))}
            </nav>
          </div>

          <div className="hidden lg:flex items-center gap-4 shrink-0">
            <div
              className="flex items-center gap-2 px-3 py-1.5 border border-white/10 bg-white/[0.03] rounded-[4px]"
              title={`Flowdren program ${program}`}
            >
              <Landmark className="w-3.5 h-3.5 text-[#AFDDFF]" strokeWidth={1.6} />
              <span className="font-mono text-[12px] text-white/80">{PROGRAM_SHORT}</span>
              <span className="text-white/25">|</span>
              <span className="font-manrope text-[11px] text-[#AFDDFF] tracking-wider">{STATUS}</span>
            </div>

            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 bg-[#AFDDFF] hover:bg-[#d1ecff] text-black font-manrope font-semibold text-[12px] uppercase tracking-wider px-4 py-2 rounded-[4px] transition-colors whitespace-nowrap"
            >
              <span>Open App</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </Link>
          </div>

          <button
            type="button"
            className="lg:hidden relative w-[40px] h-[40px] flex items-center justify-center border border-white/15 rounded-[4px] bg-white/[0.03]"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span
              className={`absolute transition-all duration-300 ${EASE_IO} ${
                menuOpen ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
              }`}
            >
              <Menu className="w-5 h-5 text-white" strokeWidth={1.6} />
            </span>
            <span
              className={`absolute transition-all duration-300 ${EASE_IO} ${
                menuOpen ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
              }`}
            >
              <X className="w-5 h-5 text-white" strokeWidth={1.6} />
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-all duration-500 ${EASE_IO} ${
          menuOpen ? "visible" : "invisible pointer-events-none"
        }`}
      >
        <div
          className={`absolute inset-0 bg-black/90 backdrop-blur-md transition-opacity duration-500 ${EASE_IO} ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setMenuOpen(false)}
        />
        <div
          className={`relative h-full flex flex-col px-6 pt-24 pb-10 transition-all duration-500 ${EASE_IO} ${
            menuOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
          }`}
        >
          <div className="flex flex-col gap-6">
            {NAV.map((n, i) => (
              <Link
                key={n.number}
                href={n.href}
                className="flex items-center gap-3 py-2 border-b border-white/10"
                style={{ transitionDelay: menuOpen ? `${100 + i * 50}ms` : "0ms" }}
                onClick={() => setMenuOpen(false)}
              >
                <span className="font-mono text-[#AFDDFF]/80 text-[13px]">{n.number}.</span>
                <span className="font-manrope text-white text-[24px] tracking-tight">{n.label}</span>
              </Link>
            ))}
          </div>

          <div className="mt-8">
            <Link
              href="/app"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#AFDDFF] text-black font-manrope font-semibold text-[13px] uppercase tracking-wider px-5 py-3.5 rounded-[4px]"
              onClick={() => setMenuOpen(false)}
            >
              <span>Open Treasury App</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-auto pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#AFDDFF]" strokeWidth={1.5} />
              <span className="font-mono text-white/80 text-[12px]">{PROGRAM_SHORT}</span>
            </div>
            <span className="font-manrope bg-[#AFDDFF] rounded-[3px] px-2 py-0.5 text-black text-[11px] font-semibold">
              {STATUS}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
