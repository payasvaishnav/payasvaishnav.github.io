import { renderCard } from "@/lib/og-card";

export const dynamic = "force-static";

export function GET() {
  return renderCard({ eyebrow: "Systems · Projects · Ideas", title: "Payas Vaishnav" });
}
