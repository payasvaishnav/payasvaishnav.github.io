"use client";

import { useRouter } from "next/navigation";
import { GAMES } from "@/lib/games";

export default function SurpriseTile() {
  const router = useRouter();
  return (
    <li className="play-tile is-surprise">
      <span className="play-dice" aria-hidden="true">🎲</span>
      <button type="button" onClick={() => router.push(`/fun/${GAMES[Math.floor(Math.random() * GAMES.length)].slug}`)}>
        Surprise me
      </button>
      <p>Can&apos;t decide? Let the dice pick.</p>
    </li>
  );
}
