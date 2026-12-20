export type TocItem = {
  id: string;
  text: string;
  level: 2 | 3;
};

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
};

function plainText(html: string) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (entity) => ENTITIES[entity] ?? entity)
    .trim();
}

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

/**
 * Gives every h2/h3 in rendered HTML a stable, unique id and returns the
 * outline. Pass the same `used` set across several chunks of one page so ids
 * stay unique across all of them.
 */
export function addHeadingIds(
  html: string,
  used: Set<string> = new Set(),
): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];

  const withIds = html.replace(
    /<h([23])>([\s\S]*?)<\/h\1>/g,
    (_match, level: string, inner: string) => {
      const text = plainText(inner);
      const base = slugify(text);
      let id = base;
      for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
      used.add(id);

      toc.push({ id, text, level: Number(level) as 2 | 3 });
      return `<h${level} id="${id}">${inner}<a class="heading-anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`;
    },
  );

  return { html: withIds, toc };
}
