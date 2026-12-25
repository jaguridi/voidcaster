// How hard each sector hits before any difficulty level is added. These two columns are the
// game's main balance knob: level 0 with an empty laboratory is meant to be almost hopeless,
// and the laboratory is what closes the gap. Numbers come from scripts/campaign.cjs.
import type { Enemy, EnemyIntent } from '../types/game';

export interface Factors { attack: number; health: number }
/** The boss room can be set apart, so a sector may close harder than it opens. */
interface SectorHostility extends Factors { boss?: Factors }

export const HOSTILITY: Record<number, SectorHostility> = {
  1: { attack: 1.5, health: 1.4 },
  2: { attack: 1.8, health: 1.7, boss: { attack: 1.95, health: 1.9 } },
  3: { attack: 2.1, health: 1.95, boss: { attack: 2.4, health: 2.2 } },
  11: { attack: 1.35, health: 1.3 },
  12: { attack: 1.65, health: 1.55, boss: { attack: 2.15, health: 1.9 } },
  21: { attack: 1.35, health: 1.3 },
  22: { attack: 1.65, health: 1.55, boss: { attack: 2.25, health: 2.05 } }
};
const NEUTRAL: Factors = { attack: 1, health: 1 };
export const hostilityOf = (sectorId: number, boss = false): Factors => {
  const sector = HOSTILITY[sectorId] ?? NEUTRAL;
  return (boss && 'boss' in sector && sector.boss) || sector;
};

/** Health an enemy has at level 0, for any text that quotes it outside a fight. */
export const standardHealth = (enemy: { maxHp: number; sectorTier: number; isBoss?: boolean }): number =>
  Math.round(enemy.maxHp * hostilityOf(enemy.sectorTier, enemy.isBoss).health);

function scaleIntents(intents: EnemyIntent[], factor: number): void {
  for (const intent of intents) {
    if (intent.type !== 'ATTACK' || typeof intent.value !== 'number') continue;
    const scaled = Math.max(1, Math.round(intent.value * factor));
    // Rewrite the number inside the trailing '(...)' detail only, so a label
    // that happens to contain a digit is never corrupted.
    const open = Math.max(0, intent.description.lastIndexOf('('));
    intent.description = intent.description.slice(0, open) + intent.description.slice(open).replace(String(intent.value), String(scaled));
    intent.value = scaled;
  }
}

/** Scales a fresh instance in place: every attack of every phase, then its health. */
export function scaleEnemy(enemy: Enemy, { attack, health }: Factors): Enemy {
  if (attack !== 1) {
    scaleIntents(enemy.intentSequence, attack);
    for (const phase of enemy.phases ?? []) scaleIntents(phase.intentSequence, attack);
    enemy.currentIntent = enemy.intentSequence[enemy.intentIndex] ?? enemy.intentSequence[0];
  }
  if (health !== 1) {
    enemy.maxHp = Math.round(enemy.maxHp * health);
    enemy.hp = enemy.maxHp;
  }
  return enemy;
}
