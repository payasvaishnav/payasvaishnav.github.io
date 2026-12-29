"use client";

import { getGame } from "@/lib/games";
import { useBest } from "./scores";

export default function BestScore({ slug }: { slug: string }) {
  const best = useBest(slug);
  return <span>{best === null ? "Not played yet" : `Best: ${getGame(slug)?.format(best)}`}</span>;
}
