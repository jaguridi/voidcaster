// ============================================================================
// Seeded random number generator (mulberry32) + helpers.
// All gameplay randomness must go through an Rng so runs and simulations are
// reproducible. Presentation-only randomness (particles) may use Math.random.
// ============================================================================

export interface Rng {
  readonly seed: number;
  /** Internal cursor, persisted independently of the initial seed. */
  getState(): number;
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [min, max] (inclusive). */
  int(min: number, max: number): number;
  /** True with probability p. */
  chance(p: number): boolean;
  /** Random element (throws on empty array). */
  pick<T>(items: readonly T[]): T;
  /** Fisher–Yates shuffle; returns a new array. */
  shuffle<T>(items: readonly T[]): T[];
  /** Weighted choice; weights <= 0 are ignored. */
  weighted<T>(items: readonly { item: T; weight: number }[]): T;
  /** Derive an independent generator from this one plus a label. */
  fork(label: string | number): Rng;
}

/** FNV-1a 32-bit hash over the string form of the parts. */
export function hashSeed(...parts: (string | number)[]): number {
  let h = 0x811c9dc5;
  const text = parts.join('|');
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function createRng(seed: number, cursor: number = seed): Rng {
  let state = cursor >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rng: Rng = {
    seed: seed >>> 0,
    getState: () => state,
    next,
    int(min, max) {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    chance(p) {
      return next() < p;
    },
    pick(items) {
      if (items.length === 0) throw new Error('Rng.pick on empty array');
      return items[Math.floor(next() * items.length)];
    },
    shuffle(items) {
      const arr = [...items];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    weighted(items) {
      const valid = items.filter(i => i.weight > 0);
      if (valid.length === 0) throw new Error('Rng.weighted with no positive weights');
      const total = valid.reduce((acc, i) => acc + i.weight, 0);
      let roll = next() * total;
      for (const entry of valid) {
        roll -= entry.weight;
        if (roll < 0) return entry.item;
      }
      return valid[valid.length - 1].item;
    },
    fork(label) {
      return createRng(hashSeed(seed, label, Math.floor(next() * 0xffffffff)));
    }
  };

  return rng;
}

/** Non-deterministic seed for a brand-new run. */
export function randomRunSeed(): number {
  const time = Date.now() >>> 0;
  const noise = Math.floor(Math.random() * 0xffffffff) >>> 0;
  return (time ^ noise) >>> 0;
}
