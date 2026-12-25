// What survives between runs: shards, laboratory levels and which stories were finished.
import type { MetaProgressionState } from '../types/game';
import { readRunHistory } from './runHistory';

export const META_STORAGE_KEY = 'voidcaster_meta_state_v1';

const EMPTY: MetaProgressionState = { voidShards: 0, totalShardsEarned: 0, upgrades: {}, completed: {}, attempts: 0 };

/** Victories from before 4.0 only live in the run history: they open the expansions too. */
export function loadMetaState(): MetaProgressionState {
  let stored: MetaProgressionState | null = null;
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    stored = raw ? JSON.parse(raw) : null;
  } catch { /* unreadable progress starts over */ }
  const meta = { ...EMPTY, ...stored, upgrades: { ...stored?.upgrades } };
  if (!stored?.completed) meta.completed = readRunHistory().some(r => r.victory) ? { CORE: 1 } : {};
  return meta;
}

/** Finishing any story opens the expansions and the specializations. */
export const expansionsUnlocked = (meta: MetaProgressionState): boolean => Object.values(meta.completed ?? {}).some(n => n > 0);
