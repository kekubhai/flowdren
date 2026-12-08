"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

/** Motion helpers for the landing. They write CSS variables directly (no React re-render per frame). */

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Writes the element's scroll progress into a CSS variable.
 * - "exit":    0 while the element's top is at/below the viewport top, 1 once it has scrolled fully out.
 * - "through": 0 when the element enters at the bottom, 1 when it leaves at the top.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, varName = "--p", mode: "exit" | "through" = "through") {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = mode === "exit" ? -r.top / r.height : (vh - r.top) / (vh + r.height);
      el.style.setProperty(varName, Math.min(1, Math.max(0, raw)).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref, varName, mode]);
}

/** Zooms content in as it enters the viewport and back out if you scroll up past it. */
export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "zoom",
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "zoom" | "rise" | "flip";
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setInView(true);
        // Only reset when the element drops back below the fold, so scrolling up replays it.
        else if (e.boundingClientRect.top > 0) setInView(false);
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`reveal reveal-${variant} ${inView ? "is-in" : ""} ${className}`}
      style={{ transitionDelay: inView ? `${delay}ms` : "0ms", ...style }}
    >
      {children}
    </div>
  );
}

/** Tilts its content in 3D toward the cursor, with a soft light glare. Mouse only; touch scrolls normally. */
export function Tilt({
  children,
  className = "",
  max = 8,
  scale = 1.015,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  scale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (k: string, v: string) => ref.current?.style.setProperty(k, v);
  const reset = () => {
    ref.current?.classList.remove("is-active");
    set("--rx", "0deg");
    set("--ry", "0deg");
    set("--ts", "1");
  };
  return (
    <div
      ref={ref}
      className={`tilt ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        e.currentTarget.classList.add("is-active");
        set("--rx", `${((0.5 - py) * max * 2).toFixed(2)}deg`);
        set("--ry", `${((px - 0.5) * max * 2).toFixed(2)}deg`);
        set("--gx", `${(px * 100).toFixed(1)}%`);
        set("--gy", `${(py * 100).toFixed(1)}%`);
        set("--ts", String(scale));
      }}
      onPointerLeave={reset}
    >
      {children}
      <span className="tilt-glare" aria-hidden="true" />
    </div>
  );
}
