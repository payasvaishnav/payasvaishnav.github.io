import type { Metadata } from "next";
import Link from "next/link";
import Art from "@/components/play/art";
import DailyBanner from "@/components/play/daily-banner";
import PlayBar from "@/components/play/play-bar";
import SurpriseTile from "@/components/play/surprise-tile";
import TileScore from "@/components/play/tile-score";
import SiteHeader from "@/components/site-header";
import { socialMetadata } from "@/lib/og-card";
import { GAMES } from "@/lib/games";

export const metadata: Metadata = {
  title: "Play",
  description: "Tiny cartoon games and a daily challenge. Beat your friends, or at least a monkey.",
  ...socialMetadata("/fun/daily/og.png"),
};

export default function PlayPage() {
  return (
    <main className="page">
      <SiteHeader />
      <PlayBar slug="hub" />
      <h2 className="play-heading">Let&apos;s play!</h2>
      <div className="play-banners">
        <DailyBanner />
        <section className="play-today is-quiz">
          <Art slug="hot-seat" />
          <div>
            <h3>Hot Seat quiz</h3>
            <p>Tech, food, films and more. Play for a huge pretend prize.</p>
            <TileScore slug="hot-seat" />
          </div>
          <Link href="/fun/hot-seat" className="play-button">Take the seat</Link>
        </section>
      </div>
      <ul className="play-tiles" role="list">
        {GAMES.filter((game) => game.slug !== "hot-seat").map((game) => (
          <li key={game.slug} className="play-tile" style={{ background: game.colour }}>
            <Art slug={game.slug} />
            <Link href={`/fun/${game.slug}`}>{game.title}</Link>
            <p>{game.blurb}</p>
            <TileScore slug={game.slug} />
          </li>
        ))}
        <SurpriseTile />
      </ul>
    </main>
  );
}
