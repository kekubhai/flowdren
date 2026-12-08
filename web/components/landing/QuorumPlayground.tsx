"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Lock, RotateCcw, ShieldAlert, Unlock, X, Zap } from "lucide-react";
import { Reveal } from "./motion";

/**
 * A local sandbox of the rule the Flowdren program enforces on every trade:
 * approvers vote, and execute_trade is refused until approvals ≥ threshold.
 * Nothing here touches the chain; it only mirrors the program's logic.
 */

type Vote = "approve" | "reject";

const APPROVERS = [
  { id: "a1", label: "approver_1", role: "Fund lead" },
  { id: "a2", label: "approver_2", role: "Risk desk" },
  { id: "a3", label: "approver_3", role: "Community seat" },
];

const EXEC_STEPS = [
  "execute_trade() — status Approved, votes ≥ threshold",
  "invoke_signed → PREDICT swap (signer: vault PDA)",
  "Outcome tokens land in the vault's ATA",
  "Ledger reconciles with the real token balance",
];

const FLY_MS = 380;
const SWIPE_PX = 110;

export default function QuorumPlayground() {
  const [threshold, setThreshold] = useState(2);
  const [votes, setVotes] = useState<Record<string, Vote>>({});
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [flying, setFlying] = useState<Vote | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [execStep, setExecStep] = useState(-1); // -1 idle, 0..n running, n done
  const start = useRef<{ x: number; y: number } | null>(null);

  const approvals = Object.values(votes).filter((v) => v === "approve").length;
  const rejections = Object.values(votes).filter((v) => v === "reject").length;
  const pending = APPROVERS.filter((a) => !votes[a.id]);
  const remaining = pending.length;
  const canExecute = approvals >= threshold;
  const impossible = !canExecute && approvals + remaining < threshold;
  const executing = execStep >= 0 && execStep < EXEC_STEPS.length;
  const executed = execStep >= EXEC_STEPS.length;

  useEffect(() => {
    if (!executing) return;
    const id = setTimeout(() => setExecStep((s) => s + 1), 750);
    return () => clearTimeout(id);
  }, [executing, execStep]);

  const cast = (vote: Vote) => {
    const top = pending[0];
    if (!top || flying || canExecute) return;
    setFlying(vote);
    setTimeout(() => {
      setVotes((v) => ({ ...v, [top.id]: vote }));
      setFlying(null);
      setDrag({ x: 0, y: 0 });
    }, FLY_MS);
  };

  const reset = () => {
    setVotes({});
    setExecStep(-1);
    setNotice(null);
    setDrag({ x: 0, y: 0 });
  };

  const changeThreshold = (t: number) => {
    if (t === threshold || executing) return;
    const hadVotes = Object.keys(votes).length > 0;
    setThreshold(t);
    setVotes({});
    setExecStep(-1);
    setNotice(hadVotes ? "config_version +1 → in-flight votes invalidated. Approvers must vote again." : null);
  };

  const tryExecute = () => {
    if (!canExecute) {
      setNotice(`execute_trade refused: ${approvals}/${threshold} approvals. The program rejects it below threshold.`);
      return;
    }
    setNotice(null);
    setExecStep(0);
  };

  // Swipe-card styles
  const intent = Math.max(-1, Math.min(1, drag.x / SWIPE_PX));
  const topTransform = flying
    ? `translate3d(${flying === "approve" ? 640 : -640}px, ${drag.y - 40}px, 0) rotate(${flying === "approve" ? 28 : -28}deg)`
    : `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x / 14}deg)`;

  return (
    <section id="quorum" className="relative w-full bg-[#020305] py-20 md:py-28 border-b border-white/10 overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none opacity-60"
        style={{ background: "radial-gradient(ellipse at 70% 40%, rgba(175,221,255,0.10), transparent 60%)" }}
      />

      <div className="relative max-w-[1440px] mx-auto px-5 md:px-[35px] grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Copy + state */}
        <Reveal className="lg:col-span-5" variant="rise">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#AFDDFF] mb-3">02 // TRY THE QUORUM</p>
          <h2 className="font-graphik text-white font-normal text-[30px] sm:text-[40px] md:text-[46px] leading-[1.05] tracking-[-0.02em]">
            No single key moves the money.
            <br />
            <span className="text-white/45">Swipe to vote and see why.</span>
          </h2>
          <p className="font-manrope text-white/60 text-[14px] leading-[1.65] mt-5 max-w-[460px]">
            Drag each approver&apos;s card right to approve or left to reject. <span className="font-mono text-white/80">execute_trade</span>{" "}
            stays locked until the threshold is met, exactly as the Flowdren program enforces it on-chain.
          </p>

          {/* Threshold control */}
          <div className="mt-8">
            <p className="font-mono text-[10.5px] tracking-[0.18em] text-white/45 mb-2.5">APPROVAL_THRESHOLD</p>
            <div className="inline-flex border border-white/15 rounded-[6px] overflow-hidden">
              {[1, 2, 3].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => changeThreshold(t)}
                  className={`font-mono text-[13px] px-4 py-2 transition-colors ${
                    t === threshold ? "bg-[#AFDDFF] text-black" : "text-white/70 hover:bg-white/[0.06]"
                  }`}
                  aria-pressed={t === threshold}
                >
                  {t} of 3
                </button>
              ))}
            </div>
          </div>

          {/* Tally */}
          <div className="mt-8 grid grid-cols-3 gap-3 max-w-[460px]">
            {[
              { k: "APPROVED", v: approvals, c: "text-[#AFDDFF]" },
              { k: "REJECTED", v: rejections, c: "text-[#ff8f8f]" },
              { k: "PENDING", v: remaining, c: "text-white" },
            ].map((s) => (
              <div key={s.k} className="border border-white/10 bg-white/[0.02] rounded-[6px] px-4 py-3">
                <p className={`font-graphik text-[28px] leading-none tally-pop ${s.c}`} key={s.v}>
                  {s.v}
                </p>
                <p className="font-mono text-[10px] tracking-wider text-white/45 mt-1.5">{s.k}</p>
              </div>
            ))}
          </div>

          {/* Quorum meter */}
          <div className="mt-5 max-w-[460px]">
            <div className="relative h-[6px] rounded-full bg-white/10 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#AFDDFF] rounded-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${Math.min(100, (approvals / threshold) * 100)}%` }}
              />
            </div>
            <p className="font-mono text-[10.5px] text-white/50 mt-2 tracking-wider">
              QUORUM {approvals}/{threshold}
            </p>
          </div>
        </Reveal>

        {/* Interactive stage */}
        <Reveal className="lg:col-span-7" delay={120}>
          <div className="relative rounded-[16px] border border-white/[0.12] bg-[#05080c] p-5 sm:p-8 overflow-hidden">
            <div className="absolute inset-0 vault-grid opacity-40 pointer-events-none" />

            {/* Proposal header */}
            <div className="relative flex flex-wrap items-start justify-between gap-3 mb-6">
              <div>
                <p className="font-mono text-[10.5px] tracking-[0.18em] text-[#AFDDFF]">TRADE_PROPOSAL · SANDBOX</p>
                <p className="font-graphik text-white text-[19px] sm:text-[22px] mt-1.5 leading-tight">BUY YES · 250 USDC · min_output set</p>
                <p className="font-manrope text-white/45 text-[12.5px] mt-1">Example proposal. Nothing here is sent on-chain.</p>
              </div>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/70 border border-white/15 rounded-[4px] px-2.5 py-1.5 hover:border-[#AFDDFF] hover:text-[#AFDDFF] transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> RESET
              </button>
            </div>

            <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* Card stack */}
              <div className="relative h-[250px] [perspective:1100px]">
                {pending.length === 0 || canExecute ? (
                  <div className="absolute inset-0 flex items-center justify-center rounded-[14px] border border-dashed border-white/15">
                    <p className="font-mono text-[11px] text-white/45 tracking-wider text-center px-6">
                      {canExecute ? "THRESHOLD MET — NO MORE VOTES NEEDED" : "ALL APPROVERS HAVE VOTED"}
                    </p>
                  </div>
                ) : (
                  pending
                    .slice(0, 3)
                    .reverse()
                    .map((a) => {
                      const depth = pending.indexOf(a);
                      const isTop = depth === 0;
                      return (
                        <div
                          key={a.id}
                          className={`absolute inset-x-2 top-2 h-[220px] rounded-[14px] border bg-[#070a10] bg-gradient-to-br from-[#0f2133] to-[#070a10] select-none ${
                            isTop ? "cursor-grab active:cursor-grabbing border-[#AFDDFF]/45 touch-none" : "border-white/[0.12]"
                          }`}
                          style={{
                            transform: isTop
                              ? topTransform
                              : `translate3d(0, ${depth * 14}px, ${-depth * 50}px) scale(${1 - depth * 0.05})`,
                            transition: isTop && dragging ? "none" : `transform ${FLY_MS}ms cubic-bezier(0.16,1,0.3,1), opacity ${FLY_MS}ms`,
                            opacity: isTop && flying ? 0 : 1,
                            filter: isTop ? undefined : `brightness(${1 - depth * 0.35})`,
                            boxShadow: isTop ? "0 30px 60px -25px rgba(175,221,255,0.35)" : undefined,
                          }}
                          onPointerDown={
                            isTop
                              ? (e) => {
                                  e.currentTarget.setPointerCapture(e.pointerId);
                                  start.current = { x: e.clientX, y: e.clientY };
                                  setDragging(true);
                                }
                              : undefined
                          }
                          onPointerMove={
                            isTop
                              ? (e) => {
                                  if (!start.current) return;
                                  setDrag({ x: e.clientX - start.current.x, y: (e.clientY - start.current.y) * 0.4 });
                                }
                              : undefined
                          }
                          onPointerUp={
                            isTop
                              ? () => {
                                  start.current = null;
                                  setDragging(false);
                                  if (drag.x > SWIPE_PX) cast("approve");
                                  else if (drag.x < -SWIPE_PX) cast("reject");
                                  else setDrag({ x: 0, y: 0 });
                                }
                              : undefined
                          }
                          onPointerCancel={
                            isTop
                              ? () => {
                                  start.current = null;
                                  setDragging(false);
                                  setDrag({ x: 0, y: 0 });
                                }
                              : undefined
                          }
                        >
                          <div className="h-full p-5 flex flex-col justify-between pointer-events-none">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[11px] text-[#AFDDFF] border border-[#AFDDFF]/30 rounded-full px-2.5 py-0.5">
                                {a.label}
                              </span>
                              <span className="font-mono text-[10px] text-white/40">{APPROVERS.indexOf(a) + 1}/3</span>
                            </div>
                            <div>
                              <p className="font-graphik text-white text-[22px] leading-tight">{a.role}</p>
                              <p className="font-manrope text-white/50 text-[12.5px] mt-1.5 leading-snug">
                                One TradeApproval PDA per approver. Voting twice is impossible.
                              </p>
                            </div>
                            <div className="flex items-center justify-between font-mono text-[10.5px] tracking-wider">
                              <span className="text-[#ff8f8f]/80">← REJECT</span>
                              <span className="text-[#AFDDFF]/90">APPROVE →</span>
                            </div>
                          </div>

                          {/* Drag intent stamps */}
                          {isTop && (
                            <>
                              <span
                                className="absolute top-5 left-5 font-mono text-[13px] font-semibold tracking-[0.2em] text-[#AFDDFF] border-2 border-[#AFDDFF] rounded-[4px] px-2 py-0.5 -rotate-12 pointer-events-none"
                                style={{ opacity: flying === "approve" ? 1 : Math.max(0, intent) }}
                              >
                                APPROVE
                              </span>
                              <span
                                className="absolute top-5 right-5 font-mono text-[13px] font-semibold tracking-[0.2em] text-[#ff8f8f] border-2 border-[#ff8f8f] rounded-[4px] px-2 py-0.5 rotate-12 pointer-events-none"
                                style={{ opacity: flying === "reject" ? 1 : Math.max(0, -intent) }}
                              >
                                REJECT
                              </span>
                            </>
                          )}
                        </div>
                      );
                    })
                )}
              </div>

              {/* Execution panel */}
              <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => cast("reject")}
                    disabled={!pending.length || canExecute || !!flying}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 font-mono text-[12px] border border-[#ff8f8f]/40 text-[#ff8f8f] rounded-[4px] py-2.5 hover:bg-[#ff8f8f]/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => cast("approve")}
                    disabled={!pending.length || canExecute || !!flying}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 font-mono text-[12px] border border-[#AFDDFF]/50 text-[#AFDDFF] rounded-[4px] py-2.5 hover:bg-[#AFDDFF]/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                </div>

                <button
                  type="button"
                  onClick={tryExecute}
                  disabled={executing || executed}
                  className={`relative overflow-hidden inline-flex items-center justify-center gap-2 font-manrope font-semibold text-[13px] uppercase tracking-wider rounded-[4px] py-3.5 transition-all duration-500 ${
                    canExecute
                      ? "bg-[#AFDDFF] text-black shadow-[0_0_40px_-8px_rgba(175,221,255,0.8)] exec-ready"
                      : "bg-white/[0.04] text-white/45 border border-white/[0.12]"
                  }`}
                >
                  {canExecute ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  {executed ? "Executed" : executing ? "Executing…" : "execute_trade"}
                </button>

                {/* Execution trace */}
                <ol className="flex flex-col gap-2">
                  {EXEC_STEPS.map((s, i) => {
                    const done = execStep > i;
                    const active = execStep === i;
                    return (
                      <li
                        key={s}
                        className={`flex items-start gap-2.5 font-mono text-[11px] leading-snug transition-all duration-500 ${
                          done ? "text-[#AFDDFF]" : active ? "text-white" : "text-white/30"
                        }`}
                      >
                        <span
                          className={`mt-[3px] w-[9px] h-[9px] shrink-0 rounded-full border transition-all duration-500 ${
                            done ? "bg-[#AFDDFF] border-[#AFDDFF]" : active ? "border-white animate-pulse" : "border-white/25"
                          }`}
                        />
                        {s}
                      </li>
                    );
                  })}
                </ol>

                {/* Status line */}
                <div className="min-h-[44px]">
                  {notice ? (
                    <p className="flex items-start gap-2 font-mono text-[11px] text-[#ffcf8f] leading-snug notice-shake" key={notice}>
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-px" /> {notice}
                    </p>
                  ) : impossible ? (
                    <p className="flex items-start gap-2 font-mono text-[11px] text-[#ff8f8f] leading-snug">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-px" /> Threshold can no longer be reached. This proposal can never
                      execute.
                    </p>
                  ) : executed ? (
                    <p className="flex items-start gap-2 font-mono text-[11px] text-[#AFDDFF] leading-snug">
                      <Zap className="w-3.5 h-3.5 shrink-0 mt-px" /> Settled atomically. In the real app this is one transaction with an
                      explorer link.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Link href="/app/proposals" className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#AFDDFF] hover:underline">
              Do it for real in Trade Proposals <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
