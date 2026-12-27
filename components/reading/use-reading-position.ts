import { useEffect, useState } from "react";

const WORDS_PER_MINUTE = 200; // same rate as lib/blog.ts

/** The article's paragraphs, headings, list items, code blocks and figures. */
export function articleBlocks(): HTMLElement[] {
  const blocks: HTMLElement[] = [];
  function visit(parent: Element) {
    for (const child of parent.children) {
      const isWrapper =
        child.matches("ul, ol") || (child.tagName === "DIV" && !child.classList.contains("code-block"));
      if (isWrapper) visit(child);
      else if (child.getClientRects().length > 0) blocks.push(child as HTMLElement);
    }
  }
  const article = document.querySelector(".post-content");
  if (article) visit(article);
  return blocks;
}

/**
 * The height on screen being read. Usually a bit above the middle, but it runs
 * to the edges at the ends of the page so the first and last lines get a turn.
 */
function readingLine(scrollY: number, maxScroll: number) {
  const height = window.innerHeight;
  if (maxScroll < height) return (height * scrollY) / maxScroll;
  const rest = height * 0.4;
  if (scrollY < rest) return scrollY;
  return Math.max(rest, height - (maxScroll - scrollY));
}

/** Minutes left in the article. Marks the current block for CSS when `dim` is on. */
export function useReadingPosition(dim: boolean) {
  const [minutesLeft, setMinutesLeft] = useState<number | null>(null);

  useEffect(() => {
    const article = document.querySelector<HTMLElement>(".post-content");
    if (!article) return;
    const words = (article.textContent ?? "").split(/\s+/).filter(Boolean).length;
    let marked: HTMLElement | null = null;
    let frame = 0;

    function mark(next: HTMLElement | null) {
      if (next === marked) return;
      marked?.removeAttribute("data-current");
      next?.setAttribute("data-current", "");
      marked = next;
    }

    function update() {
      frame = 0;
      const box = article!.getBoundingClientRect();
      const left = Math.min(1, Math.max(0, (box.bottom - window.innerHeight) / box.height));
      setMinutesLeft(Math.ceil((words * left) / WORDS_PER_MINUTE));

      if (!dim) return;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll < 40) {
        // It all fits on screen, so there is no scrolling to follow.
        article!.removeAttribute("data-dim");
        mark(null);
        return;
      }
      article!.setAttribute("data-dim", "");
      const line = readingLine(window.scrollY, maxScroll);
      const blocks = articleBlocks();
      let current = blocks[0] ?? null;
      for (const block of blocks) {
        if (block.getBoundingClientRect().top > line) break;
        current = block;
      }
      mark(current);
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Text size, images and diagrams all change the article's height.
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      mark(null);
      article.removeAttribute("data-dim");
    };
  }, [dim]);

  return minutesLeft;
}
