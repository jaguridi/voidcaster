export interface Preferences { volume: number; motion: boolean; speed: number; tutorialSeen: boolean; quickPlay: boolean }
const KEY = 'voidcaster_preferences_v1';
let cached: Preferences | undefined;
export function getPreferences(): Preferences {
  if (cached) return cached;
  const defaults: Preferences = {
    volume: 0.45,
    motion: typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: 1,
    tutorialSeen: false,
    quickPlay: false
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    cached = {
      volume: Number.isFinite(raw.volume) ? Math.min(1, Math.max(0, raw.volume)) : defaults.volume,
      motion: typeof raw.motion === 'boolean' ? raw.motion : defaults.motion,
      speed: [1, 2, 3].includes(raw.speed) ? raw.speed : 1,
      tutorialSeen: raw.tutorialSeen === true,
      quickPlay: raw.quickPlay === true
    };
  } catch { cached = defaults; }
  return cached;
}
export function setPreferences(patch: Partial<Preferences>) {
  cached = { ...getPreferences(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cached)); } catch { /* still usable without storage */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('voidcaster:preferences'));
}
