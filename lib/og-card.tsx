import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

/** Open Graph + Twitter metadata for a page whose card lives at `imagePath`. */
export function socialMetadata(imagePath: string) {
  const image = { url: imagePath, ...ogSize };
  return {
    openGraph: { siteName: "Payas Vaishnav", type: "website" as const, images: [image] },
    twitter: { card: "summary_large_image" as const, images: [image] },
  };
}

// Mirrors the site's dark theme.
const COLORS = {
  background: "#161616",
  foreground: "#f1f1f1",
  muted: "#8e8e8e",
  accent: "#8ab4ff",
};

/** Cuts text at a word boundary so a long description stays on two lines. */
function shorten(text: string, max = 130) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max).replace(/\s+\S*$/, "");
  return `${cut.replace(/[.,;:\s]+$/, "")}\u2026`;
}

function titleSize(title: string) {
  if (title.length <= 28) return 96;
  if (title.length <= 48) return 80;
  if (title.length <= 72) return 66;
  return 56;
}

type CardProps = {
  /** Section label above the title, e.g. "Library". */
  eyebrow: string;
  title: string;
  /** Optional muted text under the title, e.g. the post description. */
  detail?: string;
  /** Show the name in the top-left corner (off when the title is the name). */
  showName?: boolean;
};

export function renderCard({ eyebrow, title, detail, showName = true }: CardProps) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          padding: "64px 88px 76px 104px",
          background: COLORS.background,
          color: COLORS.foreground,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            bottom: 0,
            width: 16,
            background: COLORS.accent,
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: showName ? "space-between" : "flex-end",
            alignItems: "center",
            fontSize: 28,
          }}
        >
          {showName && <div style={{ display: "flex", fontWeight: 700 }}>Payas Vaishnav</div>}
          <div style={{ display: "flex", color: COLORS.muted }}>payasvaishnav.github.io</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: COLORS.accent,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: titleSize(title),
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: -3,
            }}
          >
            {title}
          </div>
          {detail && (
            <div
              style={{
                display: "flex",
                marginTop: 26,
                maxWidth: 960,
                fontSize: 30,
                lineHeight: 1.35,
                color: COLORS.muted,
              }}
            >
              {shorten(detail)}
            </div>
          )}
        </div>
      </div>
    ),
    ogSize,
  );
}
