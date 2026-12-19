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
  foreground: "#ececec",
  muted: "#8e8e8e",
  line: "#2e2e2e",
  accent: "#ef6f67",
};

function titleSize(title: string) {
  if (title.length <= 36) return 84;
  if (title.length <= 64) return 70;
  return 58;
}

export function renderCard({ eyebrow, title }: { eyebrow: string; title: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "76px 88px 64px",
          background: COLORS.background,
          color: COLORS.foreground,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: COLORS.accent,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 36,
              fontSize: titleSize(title),
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: -2,
            }}
          >
            {title}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 28,
            borderTop: `2px solid ${COLORS.line}`,
            fontSize: 28,
          }}
        >
          <div style={{ display: "flex", fontWeight: 600 }}>Payas Vaishnav</div>
          <div style={{ display: "flex", color: COLORS.muted }}>payasvaishnav.github.io</div>
        </div>
      </div>
    ),
    ogSize,
  );
}

export function cardDate(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    .toUpperCase();
}
