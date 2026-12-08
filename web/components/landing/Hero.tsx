"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Landmark, Lock, Unlock, Move } from "lucide-react";
import { FLOWDREN_PROGRAM_ID } from "../../lib/config";
import { prefersReducedMotion, useScrollProgress } from "./motion";

const program = FLOWDREN_PROGRAM_ID.toBase58();
const PROGRAM_SHORT = `${program.slice(0, 4)}…${program.slice(-4)}`;

function GridLines() {
  const verticalPositions = ["12.6%", "37.5%", "61.9%", "86.2%"];
  const horizontalPositions = ["32.7%", "71.4%"];
  return (
    <>
      {verticalPositions.map((left, i) => (
        <div
          key={`v${i}`}
          className="absolute top-0 h-full w-px bg-white/[0.05] anim-grid-v"
          style={{ left, animationDelay: `${300 + i * 80}ms` }}
        />
      ))}
      {horizontalPositions.map((top, i) => (
        <div
          key={`h${i}`}
          className="absolute left-0 w-full h-px bg-white/[0.05] anim-grid-h"
          style={{ top, animationDelay: `${500 + i * 120}ms` }}
        />
      ))}
      {horizontalPositions.map((top, hi) =>
        verticalPositions.map((left, vi) => (
          <div
            key={`p${hi}${vi}`}
            className="absolute anim-scale-in"
            style={{ top, left, animationDelay: `${650 + (hi * 4 + vi) * 60}ms` }}
          >
            <div className="absolute w-[10px] h-px bg-white/60 -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute w-px h-[10px] bg-white/60 -translate-x-1/2 -translate-y-1/2" />
          </div>
        ))
      )}
    </>
  );
}

function ConnectorLine({ x1, y1, x2, y2, delay }: { x1: string; y1: string; x2: string; y2: string; delay: number }) {
  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none anim-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="rgba(175,221,255,0.35)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        className="connector-flow"
      />
    </svg>
  );
}

const SQUARE =
  "absolute w-[78px] h-[78px] lg:w-[96px] lg:h-[96px] border border-white/70 bg-[#AFDDFF]/[0.04] anim-scale-in node-pulse";
const TITLE = "font-manrope text-white text-[12.5px] leading-[15.6px] whitespace-nowrap tracking-wide";
const DESC = "font-manrope text-white/60 text-[11px] leading-[15px] mt-[4px]";

function CentralNodes() {
  return (
    <div className="absolute inset-0 pointer-events-none hidden md:block">
      <div className={`${SQUARE} top-[28%] left-[60%]`} style={{ animationDelay: "900ms" }} />
      <div className="absolute top-[9%] left-[70%] anim-slide-right" style={{ animationDelay: "750ms" }}>
        <span className={TITLE}>[ TREASURY_PDA ]</span>
        <p className={`${DESC} max-w-[165px]`}>Program-owned vault holding USDC and outcome tokens.</p>
      </div>

      <div className={`${SQUARE} top-[58%] left-[33%]`} style={{ animationDelay: "1100ms" }} />
      <div className="absolute top-[73%] left-[5%] anim-slide-left" style={{ animationDelay: "950ms" }}>
        <span className={TITLE}>[ APPROVER_QUORUM ]</span>
        <p className={`${DESC} max-w-[165px]`}>On-chain votes. Below threshold, execution is refused.</p>
      </div>

      <div className={`${SQUARE} top-[61%] left-[51%]`} style={{ animationDelay: "1300ms" }} />
      <div className="absolute top-[48%] left-[77%] anim-slide-right" style={{ animationDelay: "1150ms" }}>
        <span className={TITLE}>[ PREDICT_CPI ]</span>
        <p className={`${DESC} max-w-[180px]`}>Approved trades settle atomically through the pm-AMM.</p>
      </div>

      <ConnectorLine x1="69.5%" y1="11%" x2="63.5%" y2="11%" delay={850} />
      <ConnectorLine x1="63.5%" y1="11%" x2="63.5%" y2="28%" delay={950} />
      <ConnectorLine x1="33%" y1="58%" x2="21%" y2="71%" delay={1050} />
      <ConnectorLine x1="21%" y1="71%" x2="8%" y2="71%" delay={1150} />
      <ConnectorLine x1="77%" y1="51%" x2="64%" y2="51%" delay={1200} />
      <ConnectorLine x1="64%" y1="51%" x2="51%" y2="61%" delay={1300} />
    </div>
  );
}

/** Headline words zoom in from a blur, one after another. */
function ZoomWords({ text, start }: { text: string; start: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block anim-word-zoom mr-[0.25em]" style={{ animationDelay: `${start + i * 90}ms` }}>
          {w}
        </span>
      ))}
    </>
  );
}

/**
 * A 3D vault card: tilts toward the cursor, can be dragged and springs back.
 * The quorum strip is an illustration of the rule the program enforces (2 of 3 approvals unlock execution);
 * it is not live on-chain data.
 */
const QUORUM_LOOP = [0, 1, 2, 2];
const THRESHOLD = 2;

function VaultCard() {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setTick(2); // show the unlocked state, no loop
      return;
    }
    const id = setInterval(() => setTick((t) => (t + 1) % QUORUM_LOOP.length), 1500);
    return () => clearInterval(id);
  }, []);

  const approvals = QUORUM_LOOP[tick];
  const unlocked = approvals >= THRESHOLD;

  const set = (k: string, v: string) => ref.current?.style.setProperty(k, v);
  const settle = () => {
    drag.current = null;
    ref.current?.classList.remove("is-active", "is-dragging");
    set("--dx", "0px");
    set("--dy", "0px");
    set("--rx", "0deg");
    set("--ry", "0deg");
  };

  return (
    <div className="flex flex-col items-end gap-3">
      <div
        ref={ref}
        className="vault-card relative w-[330px] h-[208px] select-none"
        onPointerDown={(e) => {
          if (prefersReducedMotion()) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.classList.add("is-dragging");
        }}
        onPointerMove={(e) => {
          if (prefersReducedMotion()) return;
          if (drag.current) {
            const dx = e.clientX - drag.current.x;
            const dy = e.clientY - drag.current.y;
            set("--dx", `${dx}px`);
            set("--dy", `${dy}px`);
            set("--rx", `${Math.max(-30, Math.min(30, -dy / 6))}deg`);
            set("--ry", `${Math.max(-30, Math.min(30, dx / 6))}deg`);
            return;
          }
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          e.currentTarget.classList.add("is-active");
          set("--rx", `${((0.5 - py) * 22).toFixed(2)}deg`);
          set("--ry", `${((px - 0.5) * 26).toFixed(2)}deg`);
          set("--gx", `${(px * 100).toFixed(1)}%`);
          set("--gy", `${(py * 100).toFixed(1)}%`);
        }}
        onPointerUp={settle}
        onPointerCancel={settle}
        onPointerLeave={() => {
          if (!drag.current) settle();
        }}
      >
        {/* Card body */}
        <div className="absolute inset-0 rounded-[16px] overflow-hidden border border-[#AFDDFF]/35 bg-gradient-to-br from-[#10263a]/95 via-[#05080d]/95 to-[#0b1420]/95 shadow-[0_40px_90px_-25px_rgba(175,221,255,0.45)]">
          <div className="absolute inset-0 vault-grid opacity-60" />
          <div className="absolute inset-0 vault-sheen" />
          <div className="absolute inset-0 vault-glare" />
        </div>

        {/* Floating layers */}
        <div className="relative h-full p-5 flex flex-col justify-between vault-layer-1 pointer-events-none">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#AFDDFF]">FLOWDREN // VAULT_PDA</p>
              <p className="font-mono text-[10.5px] text-white/45 mt-1">seeds: [&quot;vault&quot;, authority]</p>
            </div>
            <div className="w-9 h-9 rounded-full border border-[#AFDDFF]/50 bg-[#AFDDFF]/10 flex items-center justify-center vault-layer-2">
              <Landmark className="w-4 h-4 text-[#AFDDFF]" strokeWidth={1.6} />
            </div>
          </div>

          <div className="vault-layer-2">
            <p className="font-graphik text-white text-[22px] leading-none tracking-wide">{PROGRAM_SHORT}</p>
            <p className="font-mono text-[10px] text-white/40 mt-1.5 tracking-wider">PROGRAM_ID · USDC + OUTCOME TOKENS</p>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`w-[18px] h-[18px] rounded-full border transition-all duration-500 ${
                      i < approvals
                        ? "bg-[#AFDDFF] border-[#AFDDFF] shadow-[0_0_12px_rgba(175,221,255,0.8)] scale-110"
                        : "border-white/30 bg-transparent"
                    }`}
                  />
                ))}
              </div>
              <p className="font-mono text-[10px] text-white/60 tracking-wider">
                QUORUM {approvals}/{THRESHOLD} · 3 APPROVERS
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wider px-2 py-1 rounded-[4px] border transition-colors duration-500 ${
                unlocked ? "bg-[#AFDDFF] text-black border-[#AFDDFF]" : "text-white/70 border-white/25 bg-black/40"
              }`}
            >
              {unlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              {unlocked ? "EXECUTE_READY" : "EXECUTE_LOCKED"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 font-mono text-[10.5px] tracking-wider">
        <span className="inline-flex items-center gap-1.5 text-white/40">
          <Move className="w-3 h-3" /> DRAG / TILT · ILLUSTRATIVE
        </span>
        <Link href="/app/markets" className="text-[#AFDDFF] hover:underline">
          VIEW_LIVE_MARKETS →
        </Link>
      </div>
    </div>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  useScrollProgress(sectionRef, "--hs", "exit");

  return (
    <section
      ref={sectionRef}
      className="hero-stage relative w-full min-h-screen pt-[68px] overflow-hidden bg-black flex flex-col justify-between"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        e.currentTarget.style.setProperty("--my", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      }}
    >
      {/* Video: zooms out on load, zooms in as you scroll away, drifts against the cursor. */}
      <div className="absolute inset-0 hero-video-scroll">
        <div className="absolute inset-0 px-video">
          <video
            className="absolute inset-0 w-full h-full object-cover anim-intro-zoom"
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260813_115057_94c3699b-0fd1-4124-bcf3-3626bb8c1f77.mp4"
            autoPlay
            muted
            loop
            playsInline
          />
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-black pointer-events-none" />
      <div className="absolute inset-0 hero-vignette pointer-events-none" />

      <div className="hero-content-scroll relative z-10 w-full flex-1 max-w-[1440px] mx-auto px-5 md:px-[35px] py-10 md:py-[48px] flex flex-col justify-between min-h-[calc(100vh-68px)]">
        <div className="absolute inset-0 px-far pointer-events-none">
          <GridLines />
        </div>
        <div className="absolute inset-0 px-mid pointer-events-none">
          <CentralNodes />
        </div>

        {/* Headline */}
        <div className="relative z-10 pt-4 md:pt-8 max-w-[640px] px-near">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#AFDDFF] mb-4 anim-fade-up" style={{ animationDelay: "150ms" }}>
            ● SOLANA GOVERNED TREASURY PROTOCOL
          </p>
          <h1 className="font-graphik text-white font-normal leading-[1.02] tracking-[-0.02em] text-[36px] sm:text-[52px] md:text-[68px]">
            <ZoomWords text="Govern the Capital." start={260} />
            <br className="hidden sm:block" />
            <span className="text-[#AFDDFF]">
              <ZoomWords text="Trade the Outcomes." start={560} />
            </span>
          </h1>
          <p
            className="font-manrope text-white/70 text-[14px] md:text-[15px] leading-[1.6] max-w-[460px] mt-6 anim-fade-up"
            style={{ animationDelay: "900ms" }}
          >
            Pool USDC, propose positions on PREDICT markets, and execute only what your approvers sign off on. Enforced by
            the program, not a dashboard.
          </p>
        </div>

        {/* Bottom row */}
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-8 pt-16">
          <div className="flex flex-wrap items-center gap-3 anim-fade-up" style={{ animationDelay: "1050ms" }}>
            <Link
              href="/app"
              className="btn-magnet bg-[#AFDDFF] px-[20px] py-[13px] flex items-center gap-[10px] hover:bg-[#d1ecff] transition-colors rounded-[3px]"
            >
              <span className="text-black text-[15px] leading-none">&#10022;</span>
              <span className="font-manrope font-semibold text-black text-[12px] md:text-[13px] leading-[15.6px] uppercase tracking-wider">
                Open Treasury App
              </span>
            </Link>
            <a
              href="#quorum"
              className="border border-white/25 bg-black/50 backdrop-blur-sm px-[18px] py-[13px] font-manrope text-white text-[12px] md:text-[13px] uppercase tracking-wider hover:border-[#AFDDFF]/60 hover:text-[#AFDDFF] transition-colors rounded-[3px]"
            >
              Try the quorum ↓
            </a>
          </div>

          <div className="relative hidden sm:block anim-zoom-in-card px-near" style={{ animationDelay: "1200ms" }}>
            <span className="font-manrope font-semibold text-black text-[11px] tracking-wider bg-[#AFDDFF] px-[8px] py-[3px] inline-block mb-[12px]">
              NOT A WALLET — A GOVERNED TREASURY
            </span>
            <VaultCard />
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 hidden md:flex flex-col items-center gap-2 anim-fade-in" style={{ animationDelay: "1800ms" }}>
        <span className="font-mono text-[9.5px] tracking-[0.3em] text-white/40">SCROLL</span>
        <span className="w-px h-8 bg-gradient-to-b from-[#AFDDFF] to-transparent scroll-cue" />
      </div>
    </section>
  );
}
