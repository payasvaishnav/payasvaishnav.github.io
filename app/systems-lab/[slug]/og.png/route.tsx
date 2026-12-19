import { getAllSystems } from "@/lib/systems";
import { renderCard } from "@/lib/og-card";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllSystems().map(({ slug }) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const system = getAllSystems().find((candidate) => candidate.slug === slug);

  return renderCard({
    eyebrow: system ? `Systems Lab · ${system.technologies.slice(0, 3).join(" · ")}` : "Systems Lab",
    title: system?.title ?? "Systems Lab",
  });
}
