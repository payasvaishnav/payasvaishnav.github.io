import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { Game } from "@/lib/games";
import { artUrl, INK } from "@/lib/play-art";
import { CARD } from "@/lib/share-card";

/** The preview people see when a game's link is pasted into a chat. */
export function renderGameCard(game: Game) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 50, padding: "0 60px",
          background: game.colour, color: INK, border: `16px solid ${INK}`, fontFamily: "Anton",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG, not a page */}
        <img alt="" src={artUrl(game.slug, 430)} width={430} height={430} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 100, lineHeight: 1.1 }}>{game.title}</div>
          <div style={{ fontSize: 40, lineHeight: 1.3, marginTop: 18 }}>{game.blurb}</div>
          <div style={{ display: "flex", marginTop: 34 }}>
            <div style={{ display: "flex", padding: "10px 28px", fontSize: 38, color: "#fffaf0", background: INK, borderRadius: 20 }}>
              Can you beat me?
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...CARD,
      fonts: [{
        name: "Anton",
        data: fs.readFileSync(path.join(process.cwd(), "assets", "share-card", "Anton.ttf")),
        weight: 400,
        style: "normal",
      }],
    },
  );
}
