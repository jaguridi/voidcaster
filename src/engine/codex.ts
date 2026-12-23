/** Enemies met in any run. Presentation only: never read by the rules. */
const KEY = 'voidcaster_codex_v1';
/** Story and encounter variants share the page of the enemy they are based on. */
export const ENEMY_VARIANT = /_(ESCORT|HACKED|MAPPED)$/;

export function metEnemies(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}').enemies;
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}
export function meetEnemies(ids: string[]) {
  const known = metEnemies();
  const all = new Set([...known, ...ids.map(id => id.replace(ENEMY_VARIANT, ''))]);
  if (all.size === known.length) return;
  try { localStorage.setItem(KEY, JSON.stringify({ enemies: [...all] })); } catch { /* playing without storage is fine */ }
}
