import type { ReactNode } from "react";

type Palette = "rust" | "teal" | "cocoa" | "sand" | "olive";

const PALETTES: Record<Palette, string> = {
  rust: "linear-gradient(135deg, #C08460 0%, #B85138 55%, #93402B 100%)",
  teal: "linear-gradient(135deg, #2E7979 0%, #1F5D5D 55%, #154343 100%)",
  cocoa: "linear-gradient(135deg, #8A6846 0%, #6B4A2B 55%, #553A22 100%)",
  sand: "linear-gradient(135deg, #E2CE9F 0%, #D9C39A 55%, #C08460 100%)",
  olive: "linear-gradient(135deg, #8F8F48 0%, #7A7A3A 55%, #5E5E28 100%)",
};

const PALETTE_ORDER: Palette[] = ["rust", "teal", "cocoa", "sand", "olive"];

export function paletteForId(id: string): Palette {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE_ORDER[h % PALETTE_ORDER.length];
}

export function EventCover({
  palette = "rust",
  title,
  date,
  height = 200,
  children,
}: {
  palette?: Palette;
  title?: string;
  date?: string;
  height?: number;
  children?: ReactNode;
}) {
  return (
    <div
      style={{
        height,
        background: PALETTES[palette],
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        padding: 24,
        color: "#F6F0E6",
      }}
    >
      <svg
        viewBox="0 0 400 80"
        style={{
          position: "absolute",
          top: 18,
          right: 18,
          width: 160,
          opacity: 0.7,
        }}
        aria-hidden
      >
        <circle cx="20" cy="30" r="5" fill="#F6F0E6" />
        <rect
          x="58"
          y="12"
          width="10"
          height="4"
          rx="1"
          fill="#F1D4CA"
          transform="rotate(24 63 14)"
        />
        <circle cx="110" cy="50" r="4" fill="#F6F0E6" />
        <path
          d="M150 18 l 10 4 l -4 10 l -10 -4 z"
          fill="#E7D9C6"
          transform="rotate(-12 155 24)"
        />
      </svg>
      {children ?? (
        <>
          {date ? (
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                letterSpacing: 0.5,
                textTransform: "uppercase",
                opacity: 0.92,
                fontFamily: "var(--font-ui)",
              }}
            >
              {date}
            </div>
          ) : null}
          {title ? (
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 32,
                lineHeight: 1.1,
                marginTop: 4,
              }}
            >
              {title}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
