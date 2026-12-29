import { starsOf, type Game } from "@/lib/games";

export default function Stars({ game, score }: { game: Game; score: number | null }) {
  const earned = score === null ? 0 : starsOf(game, score);
  return (
    <span className="play-stars" role="img" aria-label={`${earned} of 3 stars`}>
      {[0, 1, 2].map((index) => <i key={index} className={index < earned ? "is-lit" : ""}>★</i>)}
    </span>
  );
}
