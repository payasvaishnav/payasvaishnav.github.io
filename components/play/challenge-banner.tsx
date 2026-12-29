"use client";

import { getGame } from "@/lib/games";
import { useChallenge } from "./challenge";
import { useToday } from "./daily-store";

export default function ChallengeBanner({ slug }: { slug: string }) {
  const challenge = useChallenge();
  const today = useToday();
  const game = getGame(slug);
  if (!challenge || !game) return null;
  const old = slug === "daily" && today > 0 && challenge.day !== today;
  return (
    <p className="play-dare">
      <b>{challenge.name}</b> {old ? "scored" : "dares you to beat"} <b>{game.format(challenge.score)}</b>
      {old ? " on another day. Today's rounds are new, so set your own score!" : "!"}
    </p>
  );
}
