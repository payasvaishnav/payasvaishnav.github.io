import { articleBlocks } from "./use-reading-position";

/** One paragraph-sized block and the sentences to say for it. */
export type SpokenBlock = { element: HTMLElement; sentences: string[] };

// Browsers cut off or stall on long utterances, so long sentences are split.
const MAX_LENGTH = 200;
const CODE_NOTE = "Code example, skipped.";
const SKIP = ".heading-anchor, .code-copy, script, style, svg, img";
const BREAKS = "p, li, tr, ul, ol, table, thead, tbody, blockquote, div, h1, h2, h3, h4, h5, h6";

function collect(node: Node, parts: string[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    parts.push(node.textContent ?? "");
    return;
  }
  if (!(node instanceof Element) || node.matches(SKIP)) return;
  if (node.matches("pre")) {
    parts.push("\n", CODE_NOTE, "\n");
    return;
  }
  if (node.matches("br")) {
    parts.push(" ");
    return;
  }
  const isBreak = node.matches(BREAKS);
  if (isBreak) parts.push("\n");
  node.childNodes.forEach((child) => collect(child, parts));
  if (node.matches("td, th") && node.nextElementSibling) parts.push(", ");
  if (isBreak) parts.push("\n");
}

function splitSentences(line: string) {
  if (typeof Intl.Segmenter !== "function") return line.match(/.+?(?:[.!?]+(?=\s)|$)/g) ?? [line];
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  return Array.from(segmenter.segment(line), ({ segment }) => segment);
}

/** Cuts at the last comma or space that fits, never inside a word. */
function splitLong(sentence: string) {
  const pieces: string[] = [];
  let rest = sentence.trim();
  while (rest.length > MAX_LENGTH) {
    const head = rest.slice(0, MAX_LENGTH + 1);
    const pause = Math.max(head.lastIndexOf(", "), head.lastIndexOf("; "), head.lastIndexOf(": ")) + 1;
    const cut = pause > MAX_LENGTH / 3 ? pause : head.lastIndexOf(" ");
    if (cut <= 0) break; // one enormous word
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

function sentencesOf(block: HTMLElement) {
  if (block.matches("figure")) {
    const caption = block.querySelector("figcaption")?.textContent?.trim();
    return caption ? splitLong(`Diagram: ${caption}`) : [];
  }
  const parts: string[] = [];
  collect(block, parts);
  // Newlines inside a paragraph's own text are only wrapping in the source.
  const lines = parts.map((part) => (part === "\n" ? part : part.replace(/\s+/g, " "))).join("").split("\n");
  return lines
    .map((line) => line.trim())
    .filter((line) => /[\p{L}\p{N}]/u.test(line))
    .flatMap(splitSentences)
    .flatMap(splitLong)
    .filter((sentence) => /[\p{L}\p{N}]/u.test(sentence));
}

export function spokenBlocks(): SpokenBlock[] {
  return articleBlocks()
    .map((element) => ({ element, sentences: sentencesOf(element) }))
    .filter(({ sentences }) => sentences.length > 0);
}
