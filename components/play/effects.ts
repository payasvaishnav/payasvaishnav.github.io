// Sound effects, made on the spot. Each game has its own set, and anything it
// does not define falls back to the shared one.

export type EffectName =
  | "click" | "pop" | "good" | "bad" | "win" | "lose"
  | "move" | "flap" | "shoot" | "boom" | "cheer" | "roar"
  | "tick" | "heart" | "drumroll";

/** Plays steps of the current tune's scale, e.g. "135". */
type Jingle = (steps: string, gap: number, seconds: number, volume: number) => void;

let hiss: AudioBuffer | null = null;

function hissBuffer(ctx: BaseAudioContext) {
  if (hiss && hiss.sampleRate === ctx.sampleRate) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return hiss;
}

function kit(ctx: BaseAudioContext, out: AudioNode) {
  const shape = (from: number, seconds: number, volume: number, attack: number) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(volume, from + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + seconds);
    gain.connect(out);
    return gain;
  };
  return {
    /** A tone sliding from one pitch to another. */
    tone(start: number, end: number, at: number, seconds: number, volume: number, type: OscillatorType = "sine") {
      const from = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(start, from);
      osc.frequency.exponentialRampToValueAtTime(end, from + seconds);
      osc.connect(shape(from, seconds, volume, 0.008));
      osc.start(from);
      osc.stop(from + seconds);
    },
    /** Noise through a sliding filter: thuds, crunches, swooshes, crowds. */
    noise(start: number, end: number, at: number, seconds: number, volume: number, sharp = 1, attack = 0.005) {
      const from = ctx.currentTime + at;
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      source.buffer = hissBuffer(ctx);
      source.loop = true;
      filter.type = "bandpass";
      filter.Q.value = sharp;
      filter.frequency.setValueAtTime(start, from);
      filter.frequency.exponentialRampToValueAtTime(end, from + seconds);
      source.connect(filter).connect(shape(from, seconds, volume, attack));
      source.start(from);
      source.stop(from + seconds);
    },
  };
}

type Kit = ReturnType<typeof kit>;
type Set = Partial<Record<EffectName, (kit: Kit, jingle: Jingle) => void>>;

const bell = ({ tone }: Kit, pitch: number, at = 0, volume = 0.16) => {
  tone(pitch, pitch, at, 0.7, volume);
  tone(pitch * 2.76, pitch * 2.76, at, 0.3, volume * 0.4);
};
const crash = ({ tone, noise }: Kit) => {
  noise(1800, 200, 0, 0.55, 0.7, 0.6);
  noise(5000, 2500, 0.05, 0.35, 0.2, 3);
  tone(130, 38, 0, 0.45, 0.4);
};
const crowd = ({ noise }: Kit, seconds: number, volume: number) => {
  noise(700, 1300, 0, seconds, volume, 0.7, seconds * 0.25);
  noise(1500, 2300, 0.05, seconds * 0.9, volume * 0.5, 1.2, seconds * 0.3);
};
const ook = ({ tone }: Kit, at: number, pitch = 330) => tone(pitch, pitch * 1.7, at, 0.1, 0.18, "triangle");

const SHARED: Set = {
  click: ({ tone }) => tone(440, 790, 0, 0.09, 0.16),
  pop: ({ tone }) => tone(440, 790, 0, 0.09, 0.16),
  good: (_, jingle) => jingle("58", 0.07, 0.14, 0.15),
  bad: ({ tone }) => tone(210, 120, 0, 0.2, 0.05, "square"),
  win: (_, jingle) => jingle("13589", 0.11, 0.32, 0.2),
  lose: (_, jingle) => jingle("321g", 0.19, 0.34, 0.17),
};

const SETS: Record<string, Set> = {
  "ten-seconds": { // clockwork
    move: ({ noise }) => { noise(2600, 2400, 0, 0.04, 0.5, 6); noise(1700, 1600, 0.16, 0.04, 0.5, 6); },
    good: (kit) => bell(kit, 1320),
    lose: ({ tone }) => { for (let i = 0; i < 12; i += 1) tone(i % 2 ? 1500 : 1250, i % 2 ? 1500 : 1250, i * 0.06, 0.06, 0.08, "triangle"); },
  },
  "quick-tap": { // electricity
    good: ({ tone, noise }) => { tone(2400, 180, 0, 0.13, 0.06, "sawtooth"); noise(6000, 2500, 0, 0.1, 0.25); },
    bad: ({ tone }) => { tone(95, 90, 0, 0.32, 0.09, "sawtooth"); tone(101, 95, 0, 0.32, 0.09, "sawtooth"); },
  },
  "fast-fingers": { // a typewriter
    pop: ({ noise, tone }) => { noise(3200, 2200, 0, 0.035, 0.45, 2); tone(240, 150, 0, 0.03, 0.07, "triangle"); },
    tick: ({ noise }) => noise(420, 240, 0, 0.09, 0.6, 2),
    good: (kit) => { bell(kit, 2100, 0, 0.1); kit.noise(900, 2600, 0.1, 0.22, 0.2, 3, 0.1); },
  },
  "colour-memory": { // paint and water
    pop: ({ tone }) => tone(260, 900, 0, 0.12, 0.18),
    good: ({ tone, noise }) => { tone(200, 760, 0, 0.13, 0.2); tone(320, 1100, 0.1, 0.12, 0.15); noise(900, 350, 0.02, 0.2, 0.2, 2); },
  },
  "tabla-memory": { // the drum answers
    lose: ({ tone }) => { [0, 0.22, 0.36, 0.5].forEach((at) => tone(150, 68, at, 0.4, 0.32)); tone(587, 580, 0.5, 0.3, 0.1); },
    win: ({ tone }) => { [0, 0.1, 0.2, 0.3, 0.45, 0.6].forEach((at, i) => { tone(587, 585, at, 0.16, 0.13); if (i % 2 === 0) tone(150, 74, at, 0.35, 0.3); }); },
  },
  "monkey-test": { // a monkey, obviously
    pop: (kit) => ook(kit, 0),
    good: (kit) => { ook(kit, 0); ook(kit, 0.12); ook(kit, 0.26, 460); ook(kit, 0.38, 460); },
    bad: ({ tone }) => { for (let i = 0; i < 5; i += 1) tone(900 + i * 60, 1500, i * 0.07, 0.07, 0.05, "sawtooth"); },
  },
  "flying-rickshaw": { // putt-putt and a horn
    flap: ({ tone, noise }) => { [0, 0.05, 0.1].forEach((at) => tone(120, 70, at, 0.05, 0.13, "square")); noise(500, 1100, 0, 0.13, 0.2, 1, 0.03); },
    pop: ({ tone }) => { tone(415, 400, 0, 0.1, 0.045, "square"); tone(523, 505, 0, 0.1, 0.045, "square"); },
    good: ({ noise }) => { noise(700, 2600, 0, 0.28, 0.45, 5, 0.1); noise(900, 1500, 0.34, 0.12, 0.2, 2); },
    bad: (kit) => { crash(kit); kit.tone(415, 260, 0.1, 0.5, 0.06, "square"); },
  },
  snake: { // munch, hiss
    good: ({ noise }) => { noise(1500, 700, 0, 0.07, 0.7, 2); noise(1200, 500, 0.1, 0.09, 0.6, 2); },
    lose: ({ noise }) => { noise(6500, 5000, 0, 0.8, 0.35, 1.5, 0.15); for (let i = 0; i < 9; i += 1) noise(3500, 3000, 0.1 + i * 0.06, 0.035, 0.3, 4); },
  },
  downhill: { // skis, snow and a yeti
    move: ({ noise }) => noise(3800, 1500, 0, 0.22, 0.22, 0.8, 0.06),
    bad: ({ noise, tone }) => { noise(900, 180, 0, 0.35, 0.8, 0.7); tone(110, 45, 0, 0.3, 0.4); },
    roar: ({ tone, noise }) => { tone(120, 62, 0, 0.9, 0.16, "sawtooth"); tone(127, 58, 0, 0.9, 0.14, "sawtooth"); noise(500, 220, 0, 0.9, 0.45, 1.2, 0.2); },
    boom: ({ tone, noise }) => { noise(1400, 600, 0, 0.09, 0.7, 2); noise(1100, 500, 0.14, 0.1, 0.7, 2); tone(300, 80, 0.32, 0.22, 0.3); },
  },
  stack: { // a building site
    move: ({ noise, tone }) => { tone(150, 62, 0, 0.16, 0.42); noise(700, 250, 0, 0.1, 0.5); },
    bad: ({ noise, tone }) => { [0, 0.12, 0.21, 0.33, 0.5].forEach((at) => { noise(900, 200, at, 0.18, 0.5); tone(130, 50, at, 0.15, 0.26); }); },
  },
  "odd-one-out": { // sneaky
    good: (kit) => { bell(kit, 1760, 0, 0.09); bell(kit, 2637, 0.06, 0.07); },
    bad: ({ tone }) => { tone(180, 420, 0, 0.12, 0.2, "triangle"); tone(420, 140, 0.12, 0.25, 0.2, "triangle"); },
  },
  "hot-seat": { // a television studio
    pop: ({ tone }) => { tone(330, 330, 0, 0.12, 0.12, "triangle"); tone(495, 495, 0.05, 0.14, 0.1, "triangle"); },
    tick: ({ tone }) => tone(1250, 1240, 0, 0.05, 0.03, "square"),
    heart: ({ tone }) => { tone(92, 55, 0, 0.16, 0.3); tone(92, 50, 0.2, 0.18, 0.3); },
    drumroll: ({ noise, tone }) => { for (let i = 0; i < 26; i += 1) noise(420 + i * 12, 300, i * 0.06, 0.07, 0.16 + i * 0.008, 1.5); tone(70, 140, 0, 1.55, 0.1, "triangle"); },
    win: (kit, jingle) => { jingle("1358", 0.09, 0.3, 0.2); crowd(kit, 1.5, 0.3); },
    bad: ({ tone, noise }) => { [0, 0.28, 0.56].forEach((at, i) => tone(300 - i * 34, 280 - i * 34, at, i === 2 ? 0.6 : 0.26, 0.07, "sawtooth")); noise(900, 420, 0, 0.8, 0.22, 0.8, 0.2); },
  },
  "grand-prix": { // lights, tyres and passing cars
    tick: ({ tone }) => tone(520, 520, 0, 0.16, 0.05, "square"),
    good: ({ noise, tone }) => { noise(500, 4200, 0, 0.5, 0.45, 1.2, 0.12); tone(1040, 1040, 0, 0.22, 0.04, "square"); },
    move: ({ noise, tone }) => { noise(2700, 1800, 0, 0.5, 0.3, 7); tone(850, 620, 0, 0.4, 0.02, "sawtooth"); },
    pop: ({ noise, tone }) => { noise(2000, 420, 0, 0.32, 0.4, 1.4, 0.07); tone(330, 190, 0, 0.32, 0.035, "sawtooth"); },
    bad: (kit) => { kit.noise(2600, 2200, 0, 0.25, 0.3, 8); crash(kit); },
    cheer: (kit) => { crowd(kit, 1.9, 0.5); kit.tone(440, 440, 0, 0.5, 0.03, "square"); kit.tone(554, 554, 0, 0.5, 0.03, "square"); },
  },
  "spot-kick": { // whistle, boot, net
    move: ({ tone }) => { for (let i = 0; i < 8; i += 1) tone(i % 2 ? 2350 : 2200, i % 2 ? 2200 : 2350, i * 0.035, 0.04, 0.05); },
    tick: ({ tone }) => tone(660, 990, 0, 0.07, 0.12, "triangle"),
    pop: ({ tone, noise }) => { tone(190, 60, 0, 0.16, 0.45); noise(1300, 400, 0, 0.07, 0.6); },
    good: ({ noise }) => noise(4200, 1600, 0, 0.28, 0.4, 1.2, 0.03),
    cheer: (kit) => crowd(kit, 1.7, 0.5),
    boom: (kit) => { [523, 1310, 2090].forEach((pitch) => kit.tone(pitch, pitch * 0.99, 0, 0.6, 0.09)); kit.noise(620, 330, 0.1, 1, 0.35, 0.9, 0.25); },
    bad: ({ noise, tone }) => { noise(1100, 500, 0, 0.08, 0.7, 1.5); tone(160, 80, 0, 0.12, 0.25); noise(620, 330, 0.08, 1.1, 0.4, 0.9, 0.25); },
  },
  "cricket-smash": { // leather, willow and a full stadium
    move: ({ noise }) => noise(900, 2200, 0, 0.25, 0.16, 1.5, 0.12),
    pop: ({ noise, tone }) => { noise(2200, 900, 0, 0.06, 0.8, 1.5); tone(420, 210, 0, 0.07, 0.3, "triangle"); },
    good: ({ noise, tone }) => { noise(3000, 1000, 0, 0.09, 1, 1.2); tone(560, 240, 0, 0.1, 0.42, "triangle"); },
    cheer: (kit) => crowd(kit, 1.9, 0.5),
    bad: ({ noise, tone }) => { [0, 0.06, 0.11, 0.2].forEach((at, i) => { noise(2400 - i * 300, 1200, at, 0.07, 0.7, 4); tone(700 - i * 90, 500, at, 0.06, 0.15, "triangle"); }); noise(800, 400, 0.3, 0.9, 0.35, 0.8, 0.25); },
  },
  "sky-patrol": { // pew pew
    shoot: ({ tone }) => tone(1150, 320, 0, 0.09, 0.022, "square"),
    pop: ({ noise, tone }) => { noise(2600, 1200, 0, 0.05, 0.7, 1); tone(700, 1200, 0, 0.05, 0.1); },
    boom: ({ noise, tone }) => { noise(900, 120, 0, 0.42, 0.8, 0.6); tone(170, 40, 0, 0.35, 0.36); },
    good: ({ tone }) => [523, 659, 784, 1047].forEach((note, i) => tone(note, note, i * 0.055, 0.12, 0.05, "square")),
    bad: (kit) => { kit.tone(900, 140, 0, 0.7, 0.07, "sawtooth"); crash(kit); },
  },
};

export function playEffect(ctx: BaseAudioContext, out: AudioNode, game: string, name: EffectName, jingle: Jingle) {
  const effect = SETS[game]?.[name] ?? SHARED[name] ?? SHARED.pop!;
  effect(kit(ctx, out), jingle);
}
