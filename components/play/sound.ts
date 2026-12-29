"use client";

import { useEffect, useSyncExternalStore } from "react";
import { audio, BOLS, pluck } from "@/components/life/sounds";
import { playEffect, type EffectName } from "./effects";
import { noteOf, TUNES, type Tune } from "./tunes";

// All of Play's sound: a tune for each game (see tunes.ts), and the effects.
// Everything is made in the browser, so there are no audio files to load.

const KEY = "play-sound";
let tune: Tune = TUNES.hub;
const listeners = new Set<() => void>();
let muted: boolean | null = null; // read from storage once, then kept here

export function soundOn() {
  if (muted === null) {
    try {
      muted = window.localStorage.getItem(KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return !muted;
}

export function useSoundOn() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    soundOn,
    () => true,
  );
}

export function setSound(on: boolean) {
  muted = !on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // storage unavailable: remembered for this visit only
  }
  if (on) startMusic();
  else stopMusic();
  listeners.forEach((listener) => listener());
}

/* Effects */

let game = "hub"; // whose effects to play

/** Plays steps of the current tune's scale in its own voice, so each game sounds like itself. */
function jingle(steps: string, gap: number, seconds: number, volume: number) {
  const ctx = audio();
  const loud = (volume * (LOUDNESS[tune.voice] ?? 0.1)) / 0.14;
  [...steps].forEach((letter, index) => {
    const from = ctx.currentTime + index * gap;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tune.voice;
    osc.frequency.value = hertz(noteOf(tune, letter)!);
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(loud, from + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(from);
    osc.stop(from + seconds);
  });
}

export function sfx(name: EffectName) {
  if (!soundOn()) return;
  const ctx = audio();
  playEffect(ctx, ctx.destination, game, name, jingle);
}

/** Borrows another game's effects, for the rounds of the daily challenge. */
export function useEffectsOf(slug: string) {
  useEffect(() => {
    const before = game;
    game = slug;
    return () => { game = before; };
  }, [slug]);
}

/** A running engine. Call `set` every frame with its pitch, and `stop` when it dies. */
export function startEngine(shape: OscillatorType, volume: number, bright = 520) {
  const ctx = audio();
  const osc = ctx.createOscillator();
  const wobble = ctx.createOscillator();
  const depth = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = shape;
  wobble.frequency.value = 23;
  depth.gain.value = 7;
  filter.type = "lowpass";
  filter.frequency.value = bright;
  gain.gain.value = 0;
  wobble.connect(depth).connect(osc.frequency);
  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.start();
  wobble.start();
  let running = true;
  return {
    set(pitch: number) {
      if (!running) return;
      osc.frequency.setTargetAtTime(pitch, ctx.currentTime, 0.08);
      gain.gain.setTargetAtTime(soundOn() ? volume : 0, ctx.currentTime, 0.05);
    },
    stop() {
      if (!running) return;
      running = false;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      osc.stop(ctx.currentTime + 0.4);
      wobble.stop(ctx.currentTime + 0.4);
    },
  };
}

export function bol(name: keyof typeof BOLS) {
  if (soundOn()) BOLS[name]();
}

export function string(frequency: number) {
  if (soundOn()) pluck(frequency);
}

/* Music */

const LOOKAHEAD = 0.25; // seconds of music queued in advance
const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const strings = new Map<number, AudioBuffer>();
let hiss: AudioBuffer | null = null;
let bus: GainNode | null = null;
let timer = 0;
let step = 0;
let nextAt = 0;
let quiet = 0;
let wanted = false; // true once the visitor has pressed something in Play

/** One plucked string, kept so each note is only worked out once. */
function stringBuffer(ctx: AudioContext, midi: number) {
  const ready = strings.get(midi);
  if (ready) return ready;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const period = Math.round(ctx.sampleRate / hertz(midi));
  for (let i = 0; i < data.length; i += 1) {
    data[i] = i <= period ? Math.random() * 2 - 1 : 0.497 * (data[i - period] + data[i - period - 1]);
  }
  strings.set(midi, buffer);
  return buffer;
}

function hissBuffer(ctx: AudioContext) {
  if (hiss) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return hiss;
}

// Square and sawtooth waves sound much louder than a sine at the same height.
const LOUDNESS: Partial<Record<OscillatorType, number>> = { sine: 0.2, triangle: 0.14, square: 0.045, sawtooth: 0.05 };

function playStep(ctx: AudioContext, out: GainNode, at: number) {
  const beat = step % 8;
  const bar = Math.floor(step / 8);

  const tone = (from: number, to: number, seconds: number, volume: number, shape: OscillatorType = "sine") => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds * 0.6);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + seconds);
  };
  const noise = (seconds: number, volume: number, above: number) => {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = hissBuffer(ctx);
    filter.type = "highpass";
    filter.frequency.value = above;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(at);
    source.stop(at + seconds);
  };

  if (tune.loose) {
    const letter = tune.melody[Math.floor(Math.random() * tune.melody.length)];
    const note = hertz(noteOf(tune, letter)!);
    tone(note, note, tune.ring, 0.2, tune.voice);
    tone(note / 2, note / 2, tune.ring * 1.3, 0.12, "sine");
    return;
  }

  // The chord is built from every other step of the tune's own scale.
  const root = Number(tune.chords[bar % tune.chords.length]);
  const inScale = (offset: number) => {
    const at7 = root - 1 + offset;
    return tune.key - 12 + 12 * Math.floor(at7 / 7) + tune.scale[at7 % 7];
  };
  const chord = [inScale(0), inScale(2), inScale(4), inScale(7)];

  const picked = tune.pick[beat];
  if (picked !== ".") {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = stringBuffer(ctx, chord[Number(picked) - 1]);
    gain.gain.value = beat === 0 ? 0.4 : 0.26;
    source.connect(gain).connect(out);
    source.start(at);
  }

  const low = tune.bass[beat];
  if (low !== ".") {
    const note = hertz(inScale(Number(low) - 1) - 12);
    tone(note, note, 0.3, 0.3, "triangle");
  }

  const drum = tune.drums[beat];
  if (drum === "k") tone(130, 48, 0.2, 0.42);
  if (drum === "s") noise(0.13, 0.13, 1800);
  if (drum === "h") noise(0.045, 0.09, 7000);
  if (drum === "d") tone(150, 72, 0.4, 0.42);
  if (drum === "t") {
    tone(587, 587, 0.13, 0.13);
    tone(880, 880, 0.08, 0.08);
  }

  // The melody rests every third time round, so it does not wear out.
  const letter = tune.melody[step % tune.melody.length];
  const note = noteOf(tune, letter);
  if (note !== null && Math.floor(step / tune.melody.length) % 3 < 2) {
    tone(hertz(note), hertz(note), tune.ring, LOUDNESS[tune.voice] ?? 0.1, tune.voice);
  }
}

function stopMusic() {
  window.clearInterval(timer);
  timer = 0;
  if (!bus) return;
  const old = bus;
  bus = null;
  old.gain.setTargetAtTime(0, old.context.currentTime, 0.06);
  window.setTimeout(() => old.disconnect(), 500);
}

function startMusic() {
  if (timer || tune.silent || !wanted || quiet > 0 || document.hidden || !soundOn()) return;
  const ctx = audio();
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, ctx.currentTime);
  out.gain.linearRampToValueAtTime(0.48 * (tune.level ?? 1), ctx.currentTime + 0.8);
  out.connect(ctx.destination);
  bus = out;
  nextAt = ctx.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05; // the page was busy
    while (nextAt < ctx.currentTime + LOOKAHEAD) {
      playStep(ctx, out, nextAt);
      nextAt += tune.loose ? 0.5 + Math.random() * 1.9 : 60 / tune.bpm / 2;
      step += 1;
    }
  }, 60);
}

/** Switches to a game's own tune, from the top. */
export function setTune(slug: string) {
  game = slug;
  const next = TUNES[slug] ?? TUNES.hub;
  if (next === tune) return;
  tune = next;
  step = 0;
  if (timer) stopMusic();
  startMusic();
}

/** Browsers only allow sound after a press, so the first one in Play starts the tune. */
export function wakeMusic() {
  wanted = true;
  startMusic();
}

/** Runs the music for as long as the Play pages are open. */
export function useMusic() {
  useEffect(() => {
    const onVisibility = () => (document.hidden ? stopMusic() : startMusic());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      wanted = false;
      stopMusic();
    };
  }, []);
}

/** Pauses the music where it would get in the way, or give the beat away. */
export function useQuiet(active = true) {
  useEffect(() => {
    if (!active) return;
    quiet += 1;
    stopMusic();
    return () => {
      quiet -= 1;
      startMusic();
    };
  }, [active]);
}
