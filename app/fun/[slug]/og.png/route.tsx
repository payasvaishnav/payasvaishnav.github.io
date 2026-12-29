import { DAILY, GAMES, getGame } from "@/lib/games";
import { renderGameCard } from "@/lib/play-og";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [DAILY, ...GAMES].map(({ slug }) => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return renderGameCard(getGame((await params).slug) ?? DAILY);
}
