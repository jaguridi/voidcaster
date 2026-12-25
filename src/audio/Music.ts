/**
 * Generative score, synthesized with Web Audio: no audio files and no network.
 *
 * A `Deck` plays one mood and only ever schedules ahead on the context it is
 * given, so the same code renders offline when levels have to be measured.
 * `Music` owns the live side: it crossfades decks and follows the game.
 * Nothing here is read by the rules, and variation comes from the bar number.
 */
import { SoundFX } from './SoundFX';

export type Mood = 'title' | 'explore' | 'rest' | 'combat' | 'elite' | 'boss' | 'defeat' | 'victory';

interface Chord { bass: number; notes: number[] }
interface Key { root: number; chords: Chord[]; kick: string; bass: string; snare: string; pad: OscillatorType }

/** Sixteen steps per bar; chords are semitones above the sector's root and last two bars. */
const KEYS: Record<number, Key> = {
  // Tártaro: A minor, a hull that creaks in a slow lurch.
  1: { root: 33, pad: 'sawtooth', kick: 'x.......x..x....', snare: '....x.......x..x', bass: 'x..x..x.x..x..x.',
    chords: [{ bass: 0, notes: [12, 15, 19, 26] }, { bass: -4, notes: [12, 15, 20, 24] }, { bass: 5, notes: [12, 17, 20, 24] }, { bass: -5, notes: [10, 14, 19, 22] }] },
  // Sub-Nivel Cero: F sharp minor, four on the floor under the rain.
  2: { root: 30, pad: 'sawtooth', kick: 'x...x...x...x...', snare: '....x.......x...', bass: 'x.xxx.xxx.xxx.xx',
    chords: [{ bass: 0, notes: [12, 15, 19, 26] }, { bass: -4, notes: [12, 15, 20, 24] }, { bass: 3, notes: [10, 15, 19, 22] }, { bass: -2, notes: [10, 14, 17, 22] }] },
  // Dyson: D, with a flat second and a tritone that never resolve.
  3: { root: 26, pad: 'triangle', kick: 'x.........x.....', snare: '........x.......', bass: 'x.....x...x...x.',
    chords: [{ bass: 0, notes: [24, 27, 31, 35] }, { bass: 1, notes: [25, 29, 32, 36] }, { bass: 0, notes: [24, 27, 30, 34] }, { bass: 6, notes: [22, 25, 30, 34] }] },
  // The cable: E minor, one low pulse a bar like a sonar, and a lot of water between notes.
  11: { root: 28, pad: 'triangle', kick: 'x...............', snare: '............x...', bass: 'x.......x.......',
    chords: [{ bass: 0, notes: [12, 19, 22, 26] }, { bass: -4, notes: [12, 15, 20, 26] }, { bass: 0, notes: [10, 15, 19, 26] }, { bass: -2, notes: [10, 14, 17, 24] }] },
  // The bottom: C, sinking by half steps. The chord on top stays; the floor under it does not.
  12: { root: 24, pad: 'triangle', kick: 'x.........x.....', snare: '..............x.', bass: 'x.....x.........',
    chords: [{ bass: 0, notes: [24, 27, 31, 38] }, { bass: -1, notes: [24, 27, 31, 38] }, { bass: -2, notes: [24, 27, 31, 36] }, { bass: -3, notes: [23, 27, 30, 36] }] },
  // The canteen, nine years ago: G major sevenths, a tired waltz of the clock against four beats.
  21: { root: 31, pad: 'sawtooth', kick: 'x.....x.....x...', snare: 'x...x...x...x...', bass: 'x..x..x.x..x..x.',
    chords: [{ bass: 0, notes: [12, 16, 19, 23] }, { bass: -3, notes: [12, 16, 19, 24] }, { bass: 5, notes: [12, 16, 21, 24] }, { bass: -5, notes: [11, 14, 17, 21] }] },
  // The same song a quarter past three: same chords, one note of each gone wrong.
  22: { root: 31, pad: 'sawtooth', kick: 'x.....x...x.x...', snare: 'x..x..x..x..x..x', bass: 'x.x.x.x.x.x.x.x.',
    chords: [{ bass: 0, notes: [12, 15, 19, 23] }, { bass: -3, notes: [12, 16, 18, 24] }, { bass: 6, notes: [12, 16, 21, 24] }, { bass: -5, notes: [11, 14, 17, 20] }] }
};

/** The station's call: the same eight notes on the title, over every boss and in both endings. */
const CALL: Array<[step: number, semitone: number, steps: number]> = [[0, 0, 6], [6, 7, 6], [12, 14, 4], [16, 12, 10], [32, 15, 6], [38, 14, 6], [44, 10, 4], [48, 7, 14]];

interface Style { bpm: number; heat: number; level: number; pad: number; drums: boolean; bass: boolean; call: 0 | 1 | 2; sparkle: number }
const STYLES: Record<Mood, Style> = {
  title: { bpm: 63, heat: 0, level: 1, pad: 1, drums: false, bass: false, call: 1, sparkle: .35 },
  explore: { bpm: 70, heat: 0, level: .82, pad: .9, drums: false, bass: false, call: 0, sparkle: .5 },
  rest: { bpm: 58, heat: 0, level: .75, pad: 1, drums: false, bass: false, call: 0, sparkle: .3 },
  combat: { bpm: 98, heat: .4, level: 1.25, pad: .7, drums: true, bass: true, call: 0, sparkle: .3 },
  elite: { bpm: 108, heat: .62, level: 1.2, pad: .7, drums: true, bass: true, call: 0, sparkle: .3 },
  boss: { bpm: 118, heat: .8, level: 1.15, pad: .8, drums: true, bass: true, call: 2, sparkle: 0 },
  defeat: { bpm: 52, heat: 0, level: .8, pad: 1, drums: false, bass: false, call: 1, sparkle: 0 },
  victory: { bpm: 66, heat: 0, level: 1, pad: 1, drums: false, bass: false, call: 1, sparkle: .7 }
};

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Stable pseudo-random in [0, 1) from a position in the score. */
const at = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** Per-context shared parts: one noise buffer and one reverb, whatever the number of decks. */
interface Rack { noise: AudioBuffer; reverb: ConvolverNode }
const racks = new WeakMap<BaseAudioContext, Rack>();
function rackFor(ctx: BaseAudioContext, out: AudioNode): Rack {
  let rack = racks.get(ctx);
  if (rack) return rack;
  const rate = ctx.sampleRate;
  const noise = ctx.createBuffer(1, rate, rate);
  const n = noise.getChannelData(0);
  for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const tail = ctx.createBuffer(2, Math.floor(rate * 2.6), rate);
  for (let c = 0; c < 2; c++) {
    const d = tail.getChannelData(c);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      // A one-pole lowpass on the tail: large metal rooms lose their highs first.
      low += ((Math.random() * 2 - 1) - low) * (.5 - .38 * i / d.length);
      d[i] = low * (1 - i / d.length) ** 2.6;
    }
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = tail;
  reverb.connect(out);
  rack = { noise, reverb };
  racks.set(ctx, rack);
  return rack;
}

export class Deck {
  private readonly style: Style;
  private readonly key: Key;
  private readonly stepLength: number;
  private readonly rack: Rack;
  private readonly gain: GainNode;
  private readonly send: GainNode;
  private step = 0;
  private next: number;
  heat: number;

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode, readonly mood: Mood, sector: number, private readonly exposure = 0, start = ctx.currentTime, fadeIn = 1.6) {
    this.style = STYLES[mood];
    this.key = KEYS[sector] ?? KEYS[1];
    this.heat = this.style.heat;
    this.stepLength = 60 / this.style.bpm / 4;
    this.next = start;
    this.rack = rackFor(ctx, out);
    this.gain = ctx.createGain();
    this.send = ctx.createGain();
    for (const [node, level, to] of [[this.gain, this.style.level, out], [this.send, this.style.level * .55, this.rack.reverb]] as const) {
      node.gain.setValueAtTime(0, start);
      node.gain.linearRampToValueAtTime(level, start + fadeIn);
      node.connect(to);
    }
  }

  scheduleUntil(time: number) {
    // After a long stall, rejoin the present instead of playing every missed step at once.
    if (this.next < this.ctx.currentTime - .25) this.next = this.ctx.currentTime + .05;
    while (this.next < time) { this.play(this.step, this.next); this.step++; this.next += this.stepLength; }
  }

  fadeOut(seconds: number) {
    const t = this.ctx.currentTime;
    for (const node of [this.gain, this.send]) {
      node.gain.cancelScheduledValues(t);
      node.gain.setTargetAtTime(0, t, seconds / 3);
    }
    if (typeof window !== 'undefined') window.setTimeout(() => { this.gain.disconnect(); this.send.disconnect(); }, (seconds * 2 + 1) * 1000);
  }

  private play(step: number, t: number) {
    const { key, style, heat } = this;
    const beat = step % 16;
    const bar = Math.floor(step / 16);
    const chord = key.chords[Math.floor(bar / 2) % key.chords.length];
    const phrase = Math.floor(bar / 8);
    const on = (pattern: string) => pattern[beat] === 'x';

    if (step % 32 === 0) this.pad(t, chord, this.stepLength * 32);
    if (!style.drums && step % 32 === 0) this.drone(t, key.root + chord.bass, this.stepLength * 32);

    // The first four bars of a fight leave the drums alone, then the rest comes in.
    if (style.bass && on(key.bass)) this.bass(t, key.root + chord.bass + (beat % 8 === 6 ? 12 : 0), heat);
    if (style.drums) {
      if (on(key.kick)) this.kick(t, beat === 0 ? 1 : .8);
      if (on(key.snare) && (bar >= 2 || heat > .6)) this.clank(t, beat === 4 || beat === 12 || beat === 8 ? 1 : .5);
      if (heat >= .35 && beat % 4 === 2) this.hat(t, .8);
      if (heat >= .6 && beat % 2 === 1) this.hat(t, .3 + at(step) * .2);
      if (heat >= .5 && beat % 2 === 0 && bar % 4 !== 3) this.pluck(t, key.root + 24 + chord.notes[(beat / 2 + bar) % 4], .16, .034 + heat * .012);
      // A fill closes every eight bars, so the loop breathes.
      if (bar % 8 === 7 && beat >= 12) this.clank(t, .35 + (beat - 12) * .15);
    }
    if (style.sparkle && beat % 2 === 0 && at(step + phrase * 977) < style.sparkle * .3) {
      this.bell(t, key.root + 36 + chord.notes[Math.floor(at(step * 3 + 5) * 4)], .03 + at(step * 7) * .02);
    }
    // Stray metal in the hull, only while exploring.
    if (this.mood === 'explore' && beat === 10 && at(bar * 31) < .3) this.clank(t, .28);

    if (style.call) {
      const local = step % (style.call === 2 ? 128 : 256) - (style.call === 2 ? 64 : 32);
      const note = CALL.find(([s]) => s === local);
      if (note) this.lead(t, key.root + 36 + note[1], note[2] * this.stepLength, style.call === 2);
    }
  }

  private envelope(t: number, peak: number, attack: number, end: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, end);
    return g;
  }
  private osc(type: OscillatorType, freq: number, t: number, end: number, to: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
    o.connect(to); o.start(t); o.stop(end);
    return o;
  }
  private filter(type: BiquadFilterType, freq: number, q: number): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    return f;
  }

  private pad(t: number, chord: Chord, length: number) {
    const end = t + length * 1.18;
    const g = this.ctx.createGain();
    const peak = .02 * this.style.pad;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + length * .3);
    g.gain.setValueAtTime(peak, t + length * .82);
    g.gain.linearRampToValueAtTime(0, end);
    const cutoff = 520 + this.heat * 700;
    const f = this.filter('lowpass', cutoff, .8);
    f.frequency.setValueAtTime(cutoff * .6, t);
    f.frequency.linearRampToValueAtTime(cutoff * 1.4, t + length * .5);
    f.frequency.linearRampToValueAtTime(cutoff * .6, end);
    f.connect(g); g.connect(this.gain); g.connect(this.send);
    // Contact with the Void pulls the two halves of every voice out of tune.
    const spread = 6 + this.exposure * 9;
    for (const note of chord.notes) for (const side of [-1, 1]) this.osc(this.key.pad, hz(this.key.root + 12 + note), t, end, f, side * spread);
  }
  private drone(t: number, midi: number, length: number) {
    const end = t + length * 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.085, t + length * .25);
    g.gain.setValueAtTime(.085, t + length * .8);
    g.gain.linearRampToValueAtTime(0, end);
    g.connect(this.gain);
    this.osc('sine', hz(midi), t, end, g);
    // An octave up, quieter: phone speakers cannot play the root.
    const up = this.ctx.createGain(); up.gain.value = .3; up.connect(g);
    this.osc('triangle', hz(midi + 12), t, end, up);
  }
  private bass(t: number, midi: number, heat: number) {
    const end = t + this.stepLength * 1.7;
    const g = this.envelope(t, .1, .006, end);
    const f = this.filter('lowpass', 900, 5);
    f.frequency.setValueAtTime(420 + heat * 900, t);
    f.frequency.exponentialRampToValueAtTime(150, end);
    f.connect(g); g.connect(this.gain);
    this.osc('sawtooth', hz(midi + 12), t, end, f);
    this.osc('sine', hz(midi), t, end, g);
  }
  private kick(t: number, power: number) {
    const g = this.envelope(t, .3 * power, .003, t + .26);
    const o = this.osc('sine', 130, t, t + .28, g);
    o.frequency.exponentialRampToValueAtTime(42, t + .11);
    g.connect(this.gain);
  }
  private hit(t: number, length: number, peak: number, filter: BiquadFilterNode, wet: boolean) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.rack.noise;
    const g = this.envelope(t, peak, .002, t + length);
    s.connect(filter); filter.connect(g); g.connect(this.gain);
    if (wet) g.connect(this.send);
    s.start(t, at(t) * .5, length + .02);
  }
  /** Struck hull plate: noise plus two inharmonic partials. */
  private clank(t: number, power: number) {
    this.hit(t, .16, .11 * power, this.filter('bandpass', 1700, .9), true);
    const g = this.envelope(t, .022 * power, .002, t + .3);
    g.connect(this.gain); g.connect(this.send);
    this.osc('triangle', 417, t, t + .32, g);
    this.osc('triangle', 1127, t, t + .32, g);
  }
  private hat(t: number, power: number) { this.hit(t, .045, .05 * power, this.filter('highpass', 7200, .7), false); }
  private pluck(t: number, midi: number, length: number, peak: number) {
    const g = this.envelope(t, peak, .004, t + length);
    g.connect(this.gain); g.connect(this.send);
    this.osc('triangle', hz(midi), t, t + length + .02, g);
  }
  private bell(t: number, midi: number, peak: number) {
    const g = this.envelope(t, peak, .008, t + 2.2);
    g.connect(this.gain); g.connect(this.send);
    this.osc('sine', hz(midi), t, t + 2.25, g);
    const h = this.envelope(t, peak * .3, .004, t + .7);
    h.connect(this.send);
    this.osc('sine', hz(midi) * 2.76, t, t + .75, h);
  }
  private lead(t: number, midi: number, length: number, loud: boolean) {
    const end = t + length + .5;
    const g = this.ctx.createGain();
    const peak = loud ? .05 : .042;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + (loud ? .03 : .12));
    g.gain.setTargetAtTime(peak * .6, t + .15, .3);
    g.gain.setTargetAtTime(0, t + length * .9, .14);
    const f = this.filter('lowpass', loud ? 2100 : 1300, 1.2);
    f.connect(g); g.connect(this.gain); g.connect(this.send);
    const vibrato = this.ctx.createGain(); vibrato.gain.value = 7 + this.exposure * 5;
    const lfo = this.osc('sine', 4.6, t, end, vibrato);
    void lfo;
    for (const side of [-5, 5]) vibrato.connect(this.osc(loud ? 'sawtooth' : 'triangle', hz(midi), t, end, f, side).detune);
  }
}

interface Cue { mood: Mood; sector: number; exposure: number }

class MusicPlayer {
  private cue: Cue | null = null;
  private deck: Deck | null = null;
  private timer = 0;
  private armed = false;
  private boost = 0;

  /** Ask for a mood. Safe before any gesture: it starts with the first tap or key. */
  play(mood: Mood, sector: number, exposure: number) {
    const same = this.cue && this.cue.mood === mood && this.cue.sector === sector && this.cue.exposure === exposure;
    this.cue = { mood, sector, exposure };
    if (typeof window === 'undefined') return;
    if (!this.armed) {
      this.armed = true;
      const unlock = () => { SoundFX.unlock(); this.sync(); };
      window.addEventListener('pointerdown', unlock);
      window.addEventListener('keydown', unlock);
      this.timer = window.setInterval(() => this.tick(), 120);
    }
    if (!same) { this.retire(); this.sync(); }
  }

  /** 0 = the mood's own energy; up to .4 more when a fight turns desperate. */
  setTension(extra: number) { this.boost = Math.min(.4, Math.max(0, extra)); if (this.deck) this.deck.heat = Math.min(1, STYLES[this.deck.mood].heat + this.boost); }

  private retire() { this.deck?.fadeOut(1.4); this.deck = null; }
  private sync() {
    const audio = SoundFX.musicOutput();
    if (!audio || !this.cue || SoundFX.getMuted()) { if (this.deck) this.retire(); return; }
    if (this.deck) return;
    this.deck = new Deck(audio.ctx, audio.out, this.cue.mood, this.cue.sector, this.cue.exposure, audio.ctx.currentTime + .08);
    this.setTension(this.boost);
    this.tick();
  }
  private tick() {
    if (!this.deck || SoundFX.getMuted()) { this.sync(); return; }
    const audio = SoundFX.musicOutput();
    if (audio) this.deck.scheduleUntil(audio.ctx.currentTime + .4);
  }
  dispose() { window.clearInterval(this.timer); this.retire(); this.cue = null; }
}

export const Music = new MusicPlayer();
if (import.meta.hot) import.meta.hot.dispose(() => Music.dispose());
