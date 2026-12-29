import { artSvg } from "@/lib/play-art";

export default function Art({ slug, className = "" }: { slug: string; className?: string }) {
  return <span className={`play-art ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: artSvg(slug) }} />;
}
