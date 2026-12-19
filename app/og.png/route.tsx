import { renderCard } from "@/lib/og-card";

export const dynamic = "force-static";

export function GET() {
  return renderCard({
    eyebrow: "Personal site",
    title: "Payas Vaishnav",
    detail: "Systems, projects, and ideas",
    showName: false,
  });
}
