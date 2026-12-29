// Tabla and ukulele synthesized with Web Audio, so there are no audio files to ship.

let context: AudioContext | null = null;

export function audio() {
  context ??= new AudioContext();
  // Browsers start audio suspended until the visitor interacts.
  if (context.state === "suspended") void context.resume();
  return context;
}

/** One decaying sine; `from` slides to `to` for the bayan's bend. */
function tone(from: number, to: number, seconds: number, volume: number) {
  const ctx = audio();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + seconds * 0.6);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

// Bayan is the bass drum (left hand), dayan the treble one with a few ringing overtones.
const bayan = () => tone(150, 72, 0.55, 0.5);
const rim = () => {
  tone(587, 587, 0.18, 0.16);
  tone(880, 880, 0.12, 0.1);
  tone(1470, 1470, 0.06, 0.08);
};
const ring = () => {
  tone(294, 292, 0.7, 0.2);
  tone(588, 586, 0.4, 0.09);
};

export const BOLS = {
  dha: () => { bayan(); rim(); },
  dhin: () => { bayan(); ring(); },
  na: rim,
  tin: ring,
  ge: bayan,
};

/** Karplus-Strong: a burst of noise fed back on itself sounds like a plucked string. */
export function pluck(frequency: number) {
  const ctx = audio();
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.round(rate * 1.4), rate);
  const data = buffer.getChannelData(0);
  const period = Math.round(rate / frequency);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = i <= period ? Math.random() * 2 - 1 : 0.498 * (data[i - period] + data[i - period - 1]);
  }
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.4);
  source.connect(gain).connect(ctx.destination);
  source.start();
}
