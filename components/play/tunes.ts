// One tune per game, written as short strings so they are easy to change.
//
// Notes: 1-7 are the steps of the scale, 8 and 9 carry on above, a-g are 1-7 an
// octave lower, "." is a rest. Each character is an eighth note, eight to a bar.
// Drums: k kick, s snare, h shaker, d deep tabla, t sharp tabla.

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10];
const CHARMER = [0, 2, 3, 5, 7, 8, 11];

export type Tune = {
  bpm: number;
  /** MIDI note of step 1 in the melody. */
  key: number;
  scale: number[];
  /** One chord per bar, by the step it starts on. */
  chords: string;
  melody: string;
  /** The melody's voice. Effects in the game use it too. */
  voice: OscillatorType;
  /** How long melody notes ring, in seconds. */
  ring: number;
  /** Which chord notes the ukulele plucks; "." for none. */
  pick: string;
  bass: string;
  drums: string;
  /** No beat at all: notes drift in at random. For games where a beat would help you count. */
  loose?: boolean;
  /** No music at all. */
  silent?: boolean;
  /** Evens out how loud the tunes are. */
  level?: number;
};

export const TUNES: Record<string, Tune> = {
  hub: {
    bpm: 108, key: 72, scale: MAJOR, chords: "1645", voice: "triangle", ring: 0.32, pick: "13243243", bass: "1....1..", drums: "h.t.h.t.",
    melody: "3.53.12.3.1f..f14.64.1235.2g..g23.58.53.6.53.1f.4321.f1.2.52g...",
  },
  daily: {
    bpm: 122, key: 67, scale: MAJOR, chords: "1451", voice: "triangle", ring: 0.24, pick: "1.3.2.4.", bass: "1...1...", drums: "k.s.k.sh",
    melody: "1.3.5.8.6.6.4.6.5.4.3.2.1.1.1...8.7.6.5.6.5.4.3.2.3.4.g.1...1...",
  },
  "hot-seat": {
    bpm: 72, key: 69, scale: MINOR, chords: "1165", voice: "sine", ring: 0.9, pick: "........", bass: "1.1.1.1.", drums: "d.......",
    melody: "1.......3.......6.......5...4...1.......5.......4.......2...g...",
  },
  "ten-seconds": {
    bpm: 60, key: 72, scale: LYDIAN, chords: "1", voice: "sine", ring: 2.6, pick: "........", bass: "........", drums: "........", loose: true,
    melody: "15293847",
  },
  "quick-tap": {
    bpm: 142, key: 69, scale: MINOR, chords: "1167", voice: "square", ring: 0.1, pick: "........", bass: "11.11.11", drums: "k.s.k.s.",
    melody: "1.1.3.1.5.4.3.1.6.6.8.6.7.5.7.2.1.1.3.1.8.7.5.3.6.5.6.8.7.7.7.7.",
  },
  "fast-fingers": {
    bpm: 156, key: 72, scale: MAJOR, chords: "1155", voice: "square", ring: 0.09, pick: ".3.4.3.4", bass: "1...5...", drums: "k.s.k.s.",
    melody: "5.543.3.5.543.3.4.432.2.4.432.2.1.123.3.5.568.8.7.654.4.3.2.1...",
  },
  "colour-memory": {
    bpm: 80, key: 72, scale: LYDIAN, chords: "1263", voice: "sine", ring: 1.1, pick: "13243142", bass: "1.......", drums: "........",
    melody: "5...7...6.....4.3...5...2.......8...7...5.....4.3...2...1.......",
  },
  "tabla-memory": { // no music: the tabla is the music. The key and voice are for its effects.
    bpm: 66, key: 60, scale: MAJOR, chords: "1", voice: "sine", ring: 1, pick: "........", bass: "........", drums: "........", silent: true,
    melody: "........",
  },
  "monkey-test": {
    bpm: 118, key: 67, scale: DORIAN, chords: "1414", voice: "sine", ring: 0.16, pick: "........", bass: "1..1..1.", drums: "d.tdt.dt",
    melody: "1.3.4.313.4.6.4.1.3.4.318.6.4.3.5.5.4.3.4.3.1.g.1.13.34.5.4.1...",
  },
  "flying-rickshaw": {
    bpm: 126, key: 67, scale: MIXOLYDIAN, chords: "1717", voice: "sawtooth", ring: 0.17, pick: "1.23.23.", bass: "1..1.1..", drums: "d.ttd.t.",
    melody: "5.55654.3.33432.5.55678.7.65....8.88787.5.55654.3.43212.1.......",
  },
  snake: {
    bpm: 104, key: 62, scale: CHARMER, chords: "1115", voice: "square", ring: 0.22, pick: "........", bass: "1...1.1.", drums: "k..hk.h.",
    melody: "1.2.3..23.4.5...6.5.4.3.2.1.g.2.5.6.7..68.7.6.5.4.5.4.3.2...1...",
  },
  downhill: {
    bpm: 148, key: 64, scale: MINOR, chords: "1674", voice: "sawtooth", ring: 0.13, pick: "........", bass: "11111111", drums: "khshkhsh",
    melody: "1.1.5.5.4.3.4.5.6.6.8.6.5...3...7.7.5.7.9.8.7.5.4.4.6.4.5.4.3.2.",
  },
  stack: {
    bpm: 92, key: 72, scale: MAJOR, chords: "1425", voice: "triangle", ring: 0.4, pick: "1.3.24..", bass: "1..1....", drums: "k.hsk.hs",
    melody: "5.3...5.6.4.....4.2...4.5.g.....3.5...8.6.4...6.5.4.2...g.2.5...",
  },
  "spot-kick": {
    bpm: 124, key: 62, scale: MAJOR, chords: "1645", voice: "square", ring: 0.18, pick: "1.3.1.3.", bass: "1..11...", drums: "k.s.kks.", level: 0.8,
    melody: "5.5.5...6.6.6...5.5.6.5.3.......4.4.4...5.5.5...3.2.1.2.1.......",
  },
  "grand-prix": {
    bpm: 152, key: 64, scale: MINOR, chords: "1167", voice: "square", ring: 0.12, pick: "........", bass: "1.111.11", drums: "k.shk.sh", level: 0.8,
    melody: "1...3.4.5.5.4.3.1...3.4.7.5.....6.6.5.6.8.6.5...7.7.6.7.9.7.5...",
  },
  "cricket-smash": {
    bpm: 116, key: 67, scale: MAJOR, chords: "1541", voice: "sawtooth", ring: 0.2, pick: "1.3.2.4.", bass: "1...1.1.", drums: "d.tdd.t.", level: 0.8,
    melody: "1.1.5.5.6.6.5...5.5.4.4.3.3.2...4.4.6.6.8.8.6...5.4.3.2.1...1...",
  },
  "sky-patrol": {
    bpm: 136, key: 65, scale: LYDIAN, chords: "1212", voice: "triangle", ring: 0.22, pick: "13243243", bass: "1..1..1.", drums: "k.shk.sh", level: 0.85,
    melody: "5...8.7.5.4.5...6...9.8.6.5.4...5...8.7.8.9.8...6.5.4.2.1.......",
  },
  "odd-one-out": {
    bpm: 112, key: 62, scale: DORIAN, chords: "1141", voice: "triangle", ring: 0.11, pick: "........", bass: "1.3.5.4.", drums: "..h...h.",
    melody: "1..3..5....54.3.1..3..5.......7.6..4..6....65.4.3..1..g.1.......",
  },
};

/** The MIDI number of a melody character, or null for a rest. */
export function noteOf({ key, scale }: Tune, letter: string) {
  const step = letter >= "1" && letter <= "9" ? Number(letter) - 1 : letter >= "a" && letter <= "g" ? letter.charCodeAt(0) - 97 - 7 : null;
  return step === null ? null : key + 12 * Math.floor(step / 7) + scale[((step % 7) + 7) % 7];
}
