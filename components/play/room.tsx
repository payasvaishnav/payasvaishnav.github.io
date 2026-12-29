import type { ReactNode } from "react";
import SiteHeader from "@/components/site-header";
import type { Game } from "@/lib/games";
import PlayBar from "./play-bar";

/** The page around one game. The bar is one slim row, so the game fits on screen. */
export default function Room({ game, children, foot }: { game: Game; children: ReactNode; foot: ReactNode }) {
  return (
    <main className="page">
      <SiteHeader />
      <div className="play-room" style={{ "--toon": game.colour } as React.CSSProperties}>
        <PlayBar slug={game.slug} title={game.title} />
        {children}
        <div className="play-foot">{foot}</div>
      </div>
    </main>
  );
}
