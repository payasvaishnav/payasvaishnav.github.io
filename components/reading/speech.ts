import { useSyncExternalStore } from "react";
import { spokenBlocks, type SpokenBlock } from "./speech-text";

// Reads the article aloud with the browser's own voices, one sentence per
// utterance. That is what keeps the highlight exact: it moves when a sentence
// starts, not on a guess about timing.

export type SpeechState = {
  status: "off" | "playing" | "paused";
  message: string | null;
  rate: number;
};

export const RATES = [0.75, 1, 1.25, 1.5, 2];
const NO_VOICE = "No voice is available on this device.";
const STALLED = "The voice stopped. Press play to carry on.";
const HEADER = 90; // px, the sticky header and a little air

const OFF: SpeechState = { status: "off", message: null, rate: 1 };
let state = OFF;
const listeners = new Set<() => void>();

let blocks: SpokenBlock[] = [];
let block = 0;
let sentence = 0;
let shown: HTMLElement | null = null;
let watchdog = 0;
// Chosen once per listen, so the voice never changes partway through.
let voice: SpeechSynthesisVoice | null = null;
// The sentence being spoken. Late events from a cancelled one no longer match
// it and are ignored; holding it also stops browsers losing its events.
let utterance: SpeechSynthesisUtterance | null = null;

function set(patch: Partial<SpeechState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function useSpeech() {
  return useSyncExternalStore(subscribe, () => state, () => OFF);
}

export function useSpeechSupported() {
  return useSyncExternalStore(subscribe, () => "speechSynthesis" in window, () => false);
}

/** An English voice, preferring one on the device: online ones can cut out. */
function pickVoice() {
  const english = window.speechSynthesis.getVoices().filter(({ lang }) => /^en\b/i.test(lang.replace("_", "-")));
  const local = english.filter(({ localService }) => localService);
  const pool = local.length ? local : english;
  return pool.find((candidate) => candidate.default) ?? pool[0] ?? null;
}

function onScreen(element: HTMLElement) {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > HEADER && top < window.innerHeight - HEADER;
}

function show(element: HTMLElement | null) {
  if (element === shown) return;
  // Follow along, unless the reader has scrolled off to look at something else.
  const follow = !shown || onScreen(shown);
  shown?.removeAttribute("data-speaking");
  element?.setAttribute("data-speaking", "");
  shown = element;
  if (!element || !follow) return;
  const { top, bottom } = element.getBoundingClientRect();
  if (top >= HEADER && bottom <= window.innerHeight - HEADER) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: top - window.innerHeight * 0.25, behavior: still ? "instant" : "smooth" });
}

function silence() {
  utterance = null;
  window.clearTimeout(watchdog);
  window.speechSynthesis.cancel();
}

function pauseWith(message: string | null) {
  silence();
  set({ status: "paused", message });
}

function speak() {
  silence();
  const current = blocks[block];
  if (!current) return stopSpeech();

  const text = current.sentences[sentence];
  const next = new SpeechSynthesisUtterance(text);
  utterance = next;
  voice ??= pickVoice();
  next.voice = voice;
  next.lang = voice?.lang ?? "en-US";
  next.rate = state.rate;

  const expect = (ms: number) => {
    window.clearTimeout(watchdog);
    watchdog = window.setTimeout(() => {
      if (utterance === next) pauseWith(window.speechSynthesis.getVoices().length ? STALLED : NO_VOICE);
    }, ms);
  };
  next.onstart = () => {
    if (utterance !== next) return;
    show(current.element);
    // Far longer than any voice needs, so it only trips on a real stall.
    expect(10_000 + (text.length * 250) / state.rate);
  };
  next.onend = () => {
    if (utterance !== next) return;
    sentence += 1;
    if (sentence >= current.sentences.length) {
      block += 1;
      sentence = 0;
    }
    speak();
  };
  next.onerror = () => {
    if (utterance === next) pauseWith(window.speechSynthesis.getVoices().length ? STALLED : NO_VOICE);
  };
  expect(6000);
  window.speechSynthesis.speak(next);
}

/** Starts at the top, or at the first paragraph on screen if already scrolled in. */
export function startSpeech() {
  blocks = spokenBlocks();
  if (!blocks.length) return;
  const scrolledIn = window.scrollY > window.innerHeight / 2;
  const first = blocks.findIndex(({ element }) => element.getBoundingClientRect().top >= HEADER - 10);
  block = scrolledIn && first > 0 ? first : 0;
  sentence = 0;
  voice = null;
  set({ status: "playing", message: null });
  speak();
}

// The browser's own pause() does nothing on Android, so pausing stops the voice
// and resuming repeats the current sentence.
export const pauseSpeech = () => pauseWith(null);

export function resumeSpeech() {
  set({ status: "playing", message: null });
  speak();
}

export function stopSpeech() {
  if (state.status === "off") return;
  silence();
  show(null);
  blocks = [];
  set({ status: "off", message: null });
}

/** Moves by whole paragraphs. */
export function skipSpeech(by: 1 | -1) {
  block = Math.min(blocks.length - 1, Math.max(0, block + by));
  sentence = 0;
  if (state.status === "playing") return speak();
  show(blocks[block].element);
}

export function setSpeechRate(rate: number) {
  set({ rate });
  if (state.status === "playing") speak();
}
