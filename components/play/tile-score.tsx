"use client";

import { getGame } from "@/lib/games";
import { useBest } from "./scores";
import Stars from "./stars";

export default function TileScore({ slug }: { slug: string }) {
  const best = useBest(slug);
  const game = getGame(slug)!;
  return (
    <span className="play-tile-score">
      <Stars game={game} score={best} />
      {best === null ? "Not played yet" : game.format(best)}
    </span>
  );
}
