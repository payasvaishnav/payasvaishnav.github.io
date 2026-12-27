import { getEssayParams, getEssays } from "@/lib/thoughts";
import { renderCard } from "@/lib/og-card";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getEssayParams();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const essay = getEssays().find((candidate) => candidate.slug === slug);

  return renderCard({
    section: "Thoughts",
    title: essay?.title ?? "Thoughts",
    detail: essay?.description,
  });
}
