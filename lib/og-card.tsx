import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { BACKDROPS, CARD, SHADOW, TILT, cardBackground, cardColors, layoutCard, type CardLine } from "@/lib/share-card";

/** Open Graph + Twitter metadata for a page whose card lives at `imagePath`. */
export function socialMetadata(imagePath: string) {
  const image = { url: imagePath, ...CARD };
  return {
    openGraph: { siteName: "Payas Vaishnav", type: "website" as const, images: [image] },
    twitter: { card: "summary_large_image" as const, images: [image] },
  };
}

const BACKDROP = BACKDROPS[0].value;
const COLORS = cardColors(BACKDROP);
const solidShadow = Array.from({ length: SHADOW }, (_, i) => `${i + 1}px ${i + 1}px 0 ${COLORS.shadow}`).join(", ");

const asset = (name: string) => fs.readFileSync(path.join(process.cwd(), "assets", "share-card", name));

/** A strip of handwritten tape. */
function Tape({ text, tilt }: { text: string; tilt: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height: 56,
        padding: "0 20px",
        background: COLORS.paper,
        color: COLORS.ink,
        fontFamily: "Marker",
        fontSize: 34,
        transform: `rotate(${tilt}deg)`,
        boxShadow: `5px 5px 0 ${COLORS.ink}`,
      }}
    >
      {text}
    </div>
  );
}

function Line({ line, color, textShadow }: { line: CardLine; color: string; textShadow?: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: line.x,
        top: line.top,
        display: "flex",
        whiteSpace: "nowrap",
        fontFamily: "Anton",
        fontSize: line.size,
        lineHeight: line.lineHeight,
        color,
        ...(textShadow ? { textShadow } : {}),
      }}
    >
      {line.text}
    </div>
  );
}

type CardProps = {
  /** Section label in the corner, e.g. "Library". */
  section: string;
  title: string;
  /** One or two lines on the strip at the bottom. */
  detail?: string;
};

/** The same card for every post; only the words change. */
export function renderCard({ section, title, detail }: CardProps) {
  const layout = layoutCard(title, detail);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not a page */}
        <img
          alt=""
          src={cardBackground(BACKDROP, layout.detail.length > 0)}
          width={CARD.width}
          height={CARD.height}
          style={{ position: "absolute", top: 0, left: 0 }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: CARD.width,
            height: CARD.height,
            display: "flex",
            transform: `rotate(${TILT}deg)`,
          }}
        >
          {layout.title.map((line, index) => (
            <Line
              key={`title-${index}`}
              line={line}
              color={index > 0 && index === layout.title.length - 1 ? COLORS.lastLine : COLORS.title}
              textShadow={solidShadow}
            />
          ))}
          {layout.detail.map((line, index) => (
            <Line key={`detail-${index}`} line={line} color={COLORS.paper} />
          ))}
          <div style={{ position: "absolute", left: 52, top: 36, width: 1096, display: "flex", justifyContent: "space-between" }}>
            <Tape text={section.toLowerCase()} tilt={-1.5} />
            <Tape text="payas vaishnav" tilt={3} />
          </div>
        </div>
      </div>
    ),
    {
      ...CARD,
      fonts: [
        { name: "Anton", data: asset("Anton.ttf"), weight: 400, style: "normal" },
        { name: "Marker", data: asset("PermanentMarker.ttf"), weight: 400, style: "normal" },
      ],
    },
  );
}
