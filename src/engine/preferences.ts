import { CHARACTER_CLASSES } from '../data/classes';
import { STORIES, type StoryId } from '../data/stories';
import { subclassById } from '../data/subclasses';

/** What the last run was started with, to offer it again. */
export interface LastSetup { story: StoryId; classId: string; subclass: string | null }
export interface Preferences { volume: number; music: number; muted: boolean; motion: boolean; speed: number; tutorialSeen: boolean; quickPlay: boolean; /** Begin new runs at the dock. Switches itself off once it has been played. */ prologue: boolean; lastSetup?: LastSetup }
const KEY = 'voidcaster_preferences_v1';
let cached: Preferences | undefined;
const readSetup = (raw: Partial<LastSetup> | undefined): LastSetup | undefined => {
  const story = STORIES.find(s => s.id === raw?.story), cls = CHARACTER_CLASSES.find(c => c.id === raw?.classId);
  if (!story || !cls) return undefined;
  return { story: story.id, classId: cls.id, subclass: subclassById(raw?.subclass)?.classId === cls.id ? raw!.subclass! : null };
};
export function getPreferences(): Preferences {
  if (cached) return cached;
  const defaults: Preferences = {
    volume: 0.45,
    music: 0.7,
    muted: false,
    motion: typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: 1,
    tutorialSeen: false,
    quickPlay: false,
    prologue: true
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    cached = {
      volume: Number.isFinite(raw.volume) ? Math.min(1, Math.max(0, raw.volume)) : defaults.volume,
      music: Number.isFinite(raw.music) ? Math.min(1, Math.max(0, raw.music)) : defaults.music,
      muted: raw.muted === true,
      motion: typeof raw.motion === 'boolean' ? raw.motion : defaults.motion,
      speed: [1, 2, 3].includes(raw.speed) ? raw.speed : 1,
      tutorialSeen: raw.tutorialSeen === true,
      quickPlay: raw.quickPlay === true,
      prologue: raw.prologue !== false,
      lastSetup: readSetup(raw.lastSetup)
    };
  } catch { cached = defaults; }
  return cached;
}
export function setPreferences(patch: Partial<Preferences>) {
  cached = { ...getPreferences(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cached)); } catch { /* still usable without storage */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('voidcaster:preferences'));
}
