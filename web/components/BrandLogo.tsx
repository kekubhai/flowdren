import Link from "next/link";

export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block" }}
    >
      <rect width="64" height="64" rx="14" fill="#080A0E" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" stroke="#AFDDFF" strokeOpacity="0.45" strokeWidth="2" />
      <path d="M16 22L32 13L48 22V32L32 23L16 32V22Z" fill="#AFDDFF" />
      <path d="M16 34L32 25L48 34V43L32 52L16 43V34Z" stroke="#FFFFFF" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="32" cy="38.5" r="3.5" fill="#AFDDFF" />
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  subtitle = "TREASURY",
  compact = false,
}: {
  href?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="Flowdren home"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        color: "#ffffff",
        textDecoration: "none",
        userSelect: "none",
      }}
    >
      <BrandMark size={compact ? 24 : 28} />
      <span style={{ display: "inline-flex", alignItems: "baseline", gap: "6px" }}>
        <span
          style={{
            fontWeight: 600,
            fontSize: compact ? "15px" : "17px",
            letterSpacing: "-0.02em",
            color: "#ffffff",
            lineHeight: 1,
          }}
        >
          FLOWDREN
        </span>
        {subtitle && (
          <span
            style={{
              fontFamily: "var(--mono, 'JetBrains Mono', ui-monospace, monospace)",
              fontSize: "11px",
              color: "rgba(175, 221, 255, 0.85)",
              letterSpacing: "0.08em",
              lineHeight: 1,
            }}
          >
            // {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
