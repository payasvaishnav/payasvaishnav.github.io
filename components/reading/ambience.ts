// Background sound for focus mode, synthesized with Web Audio, so there are no
// audio files to ship or license.

export type Sound = "music" | "rain" | "noise";

const FADE = 1.2; // seconds
const CHORD_SECONDS = 11;

// Slow, unresolved chords that never ask for attention, as frequencies in Hz.
const CHORDS = [
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
  [110.0, 164.81, 196.0, 261.63], // Am7
  [87.31, 130.81, 220.0, 329.63], // Fmaj7
  [98.0, 146.83, 220.0, 293.66], // Gsus2
];
const SPARKLE = [523.25, 587.33, 659.25, 783.99, 880.0]; // C major pentatonic

let context: AudioContext | null = null;
let master: GainNode | null = null;
let stopCurrent: (() => void) | null = null;

/** Noise that loops without a click: the tail is blended into the start. */
function noiseBuffer(ctx: AudioContext, brown: boolean) {
  const length = ctx.sampleRate * 8;
  const blend = ctx.sampleRate;
  const raw = new Float32Array(length + blend);
  let last = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    raw[i] = brown ? last * 3.5 : white;
  }
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  data.set(raw.subarray(0, length));
  for (let i = 0; i < blend; i += 1) {
    const t = i / blend;
    data[i] = raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t);
  }
  return buffer;
}

function playNoise(
  ctx: AudioContext,
  out: AudioNode,
  { brown, highpass, lowpass, volume }: { brown: boolean; highpass: number; lowpass: number; volume: number },
) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, brown);
  source.loop = true;
  const high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = highpass;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(high).connect(low).connect(gain).connect(out);
  source.start();
  return () => source.stop();
}

function playMusic(ctx: AudioContext, out: AudioNode) {
  // A soft echo stands in for a room.
  const wet = ctx.createDelay(1);
  wet.delayTime.value = 0.55;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.45;
  wet.connect(feedback).connect(wet);
  wet.connect(out);

  function note(frequency: number, type: OscillatorType, start: number, attack: number, seconds: number, volume: number) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.detune.value = Math.random() * 8 - 4;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.linearRampToValueAtTime(0, start + seconds);
    osc.connect(low).connect(gain);
    gain.connect(out);
    gain.connect(wet);
    osc.start(start);
    osc.stop(start + seconds);
  }

  let step = 0;
  function next() {
    const now = ctx.currentTime + 0.05;
    // Each chord outlasts its slot, so it melts into the one after.
    for (const frequency of CHORDS[step % CHORDS.length]) {
      note(frequency, "triangle", now, 4, CHORD_SECONDS + 5, 0.07);
    }
    for (let i = 0; i < 2; i += 1) {
      const pitch = SPARKLE[Math.floor(Math.random() * SPARKLE.length)];
      note(pitch, "sine", now + 2 + Math.random() * (CHORD_SECONDS - 3), 0.08, 3.5, 0.03);
    }
    step += 1;
  }
  next();
  const timer = window.setInterval(next, CHORD_SECONDS * 1000);
  return () => window.clearInterval(timer);
}

export function stopSound() {
  stopCurrent?.();
  stopCurrent = null;
}

/** Must be called from a click, or the browser keeps the audio suspended. */
export function playSound(sound: Sound, volume: number) {
  context ??= new AudioContext();
  const ctx = context;
  if (ctx.state === "suspended") void ctx.resume();
  if (!master) {
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  master.gain.value = volume;
  stopSound();

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE);
  bus.connect(master);

  const stops: (() => void)[] = [];
  if (sound === "music") {
    stops.push(playMusic(ctx, bus));
  } else if (sound === "rain") {
    stops.push(playNoise(ctx, bus, { brown: false, highpass: 500, lowpass: 4200, volume: 0.07 }));
    stops.push(playNoise(ctx, bus, { brown: true, highpass: 40, lowpass: 400, volume: 0.35 }));
  } else {
    stops.push(playNoise(ctx, bus, { brown: true, highpass: 20, lowpass: 900, volume: 0.6 }));
  }

  stopCurrent = () => {
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, FADE / 5);
    window.setTimeout(() => {
      stops.forEach((stop) => stop());
      bus.disconnect();
    }, FADE * 1000);
  };
}

export function setSoundVolume(volume: number) {
  if (context && master) master.gain.setTargetAtTime(volume, context.currentTime, 0.05);
}
