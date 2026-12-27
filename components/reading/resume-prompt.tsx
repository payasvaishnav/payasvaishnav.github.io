"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSpeech } from "./speech";
import { articleBlocks } from "./use-reading-position";

const STORAGE_KEY = "read-positions";
const MAX_POSTS = 30;
const MIN_WORDS = 600; // about 3 minutes; shorter posts are easy to find your way in
const LINE = 90; // px from the top, just under the sticky header

// A place in the text rather than a scroll offset, so it survives a different
// screen, text size or focus mode. The text itself guards against later edits.
// `into` is how far through the block, as a share of its height.
type Place = { index: number; text: string; into: number };
type Saved = Place & { path: string };

function readAll(): Saved[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(path: string, place: Place | null) {
  try {
    const others = readAll().filter((entry) => entry.path !== path);
    const list = place ? [{ path, ...place }, ...others].slice(0, MAX_POSTS) : others;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable (private mode)
  }
}

function textOf(block: Element) {
  // A diagram's own text changes once it has been drawn; its caption does not.
  const source = block.matches("figure") ? block.querySelector("figcaption") : block;
  return (source?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function currentPlace(): Place | null {
  const blocks = articleBlocks();
  const index = blocks.findIndex((block) => block.getBoundingClientRect().bottom > LINE && textOf(block));
  if (index < 0) return null;
  const { top, height } = blocks[index].getBoundingClientRect();
  return { index, text: textOf(blocks[index]), into: (LINE - top) / height };
}

/** The saved block, or null if that passage has since been edited away. */
function findBlock(place: Place) {
  const matches = articleBlocks()
    .map((element, index) => ({ element, distance: Math.abs(index - place.index) }))
    .filter(({ element }) => textOf(element) === place.text)
    .sort((a, b) => a.distance - b.distance);
  return matches[0]?.element ?? null;
}

function sectionOf(target: Element) {
  let section = "";
  for (const block of articleBlocks()) {
    if (block.matches("h2, h3")) section = textOf(block).replace(/#$/, "");
    if (block === target) break;
  }
  return section;
}

function goTo(place: Place) {
  const target = findBlock(place);
  const article = document.querySelector<HTMLElement>(".post-content");
  if (!target || !article) return;

  const jump = () => {
    const { top, height } = target.getBoundingClientRect();
    window.scrollBy({ top: top + place.into * height - LINE, behavior: "instant" });
  };
  // Images above load late and push the text down, so hold the place until
  // they are in or the reader takes over.
  article.querySelectorAll("img").forEach((image) => {
    if (image.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) image.loading = "eager";
  });
  const observer = new ResizeObserver(jump);
  const events = ["wheel", "touchstart", "pointerdown", "keydown"];
  const release = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    events.forEach((name) => window.removeEventListener(name, release));
  };
  const timer = window.setTimeout(release, 5000);
  events.forEach((name) => window.addEventListener(name, release, { passive: true }));
  jump();
  observer.observe(article);

  // Keyboard and screen reader users carry on from here too.
  target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
}

/** Remembers, in this browser only, how far into a long post the reader got. */
export default function ResumePrompt() {
  const [offer, setOffer] = useState<{ place: Place; section: string } | null>(null);
  const { status } = useSpeech();

  useEffect(() => {
    const article = document.querySelector<HTMLElement>(".post-content");
    if (!article || textOf(article).split(" ").length < MIN_WORDS) return;
    const path = window.location.pathname;
    const saved = readAll().find((entry) => entry.path === path);
    let timer = 0;

    // After a frame, so a reload or a #section link has already scrolled.
    const frame = window.requestAnimationFrame(() => {
      if (!saved || window.location.hash || window.scrollY > window.innerHeight / 2) return;
      const target = findBlock(saved);
      if (target) setOffer({ place: saved, section: sectionOf(target) });
    });

    function save() {
      window.clearTimeout(timer);
      timer = 0;
      // Near the top there is nothing to resume, and an older place may still be wanted.
      if (window.scrollY < window.innerHeight / 2) return;
      const finished = article!.getBoundingClientRect().bottom <= window.innerHeight;
      write(path, finished ? null : currentPlace());
    }
    function onScroll() {
      if (window.scrollY > window.innerHeight) setOffer(null);
      if (!timer) timer = window.setTimeout(save, 400);
    }
    function onLeave() {
      if (timer) save();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  if (!offer || status !== "off") return null;

  return (
    <div className="reading-float resume-prompt" role="region" aria-label="Continue reading">
      <button
        type="button"
        className="resume-go"
        onClick={() => {
          setOffer(null);
          goTo(offer.place);
        }}
      >
        Continue reading{offer.section && <span>: {offer.section}</span>}
      </button>
      <button type="button" className="reading-toggle" aria-label="Dismiss" title="Dismiss" onClick={() => setOffer(null)}>
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
