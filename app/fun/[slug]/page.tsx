import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Arcade from "@/components/play/arcade";
import BestScore from "@/components/play/best-score";
import Room from "@/components/play/room";
import { socialMetadata } from "@/lib/og-card";
import { GAMES } from "@/lib/games";
import { pageLinks } from "@/lib/page-links";

type GamePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
  return GAMES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = GAMES.find((candidate) => candidate.slug === slug);
  if (!game) return { title: "Game Not Found" };
  return {
    title: game.title,
    description: game.blurb,
    ...socialMetadata(`/fun/${slug}/og.png`),
    alternates: pageLinks(`/fun/${slug}/`),
  };
}

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const game = GAMES.find((candidate) => candidate.slug === slug);
  if (!game) notFound();
  const next = GAMES[(GAMES.indexOf(game) + 1) % GAMES.length];

  return (
    <Room
      game={game}
      foot={(
        <>
          <BestScore slug={slug} />
          <Link href={`/fun/${next.slug}`}>Next: {next.title} →</Link>
        </>
      )}
    >
      <Arcade slug={slug} />
    </Room>
  );
}
