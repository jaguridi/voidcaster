// Rules of a run that both the game and the simulator apply: what a run starts with and what
// it leaves behind. Pure functions, no storage.
import { Card, CharacterClass, CyberwareImplant, ExpansionId } from '../types/game';
import { CORRUPTION_LEVELS, CORRUPTION_MALWARE_LEVEL } from '../data/corruption';
import { createCardInstance, upgradeCard } from '../data/cards';
import { LabBonuses } from '../data/metaUpgrades';
import { generateCardRewards, generateImplantChoices } from '../data/rewards';
import { sectorPosition } from '../data/stories';
import { XP_THRESHOLDS } from '../data/talents';
import { createRng, hashSeed } from './rng';

export const START_CREDITS = 45;

/** The class as it leaves the hangar, with the laboratory already applied. */
export function equipClass(template: CharacterClass, lab: LabBonuses): CharacterClass {
  const cls: CharacterClass = JSON.parse(JSON.stringify(template));
  cls.maxHp += lab.HULL_REINFORCEMENT;
  cls.startingShield += lab.SHIELD_CAPACITOR;
  cls.weapon = overclockWeapon(cls.weapon, lab);
  return cls;
}
export const overclockWeapon = <W extends { damage?: number; shield?: number }>(weapon: W, lab: LabBonuses): W => ({
  ...weapon,
  damage: weapon.damage ? weapon.damage + lab.WEAPON_OVERCLOCK : undefined,
  shield: weapon.shield ? weapon.shield + lab.WEAPON_OVERCLOCK : undefined
});

/** Starting deck. The first copies are upgraded last, so a small bonus lands on the special cards. */
export function startingDeck(cls: CharacterClass, lab: LabBonuses, corruption: number): Card[] {
  const deck = cls.startingDeck.map(baseId => createCardInstance(baseId));
  for (let i = deck.length - 1, left = lab.HONED_DECK; i >= 0 && left > 0; i--, left--) deck[i] = upgradeCard(deck[i]);
  if (corruption >= CORRUPTION_MALWARE_LEVEL) deck.push(createCardInstance('MALWARE_GLITCH'));
  return deck;
}

export function startingImplants(lab: LabBonuses): CyberwareImplant[] {
  if (!lab.RESERVE_CELL) return [];
  return [{
    id: 'RESERVE_CELL', name: 'Célula de Reserva Cuántica', description: `+${lab.RESERVE_CELL} de Energía en el Turno 1 de cada combate.`,
    value: lab.RESERVE_CELL, rarity: 'RARE', icon: 'Zap', trigger: 'TURN_START', effectId: 'STARTING_ENERGY'
  }];
}

/** What the player chooses before setting out: an implant, then a card. Empty without the upgrades. */
export function openingOffers(seed: number, cls: CharacterClass, lab: LabBonuses, expansions: ExpansionId[]): { cards: Card[]; implants: CyberwareImplant[] } {
  const rng = createRng(hashSeed(seed, 0, 0, 'hangar'));
  return {
    implants: lab.IMPLANT_BAY ? generateImplantChoices(rng.fork('implants'), [], lab.IMPLANT_BAY, expansions) : [],
    cards: lab.LOCKER_CARD ? generateCardRewards(rng.fork('cards'), cls.id, lab.LOCKER_CARD > 1 ? 'ELITE' : 'NORMAL', 3, expansions) : []
  };
}
export const openingXp = (lab: LabBonuses): number => XP_THRESHOLDS[lab.TRAINING] ?? 0;
export const lastBreathHp = (lab: LabBonuses, maxHp: number): number => Math.round((maxHp * lab.LAST_BREATH) / 100);

export interface ShardReport { base: number; depth: number; kills: number; sectors: number; victory: number; multiplier: number; total: number }
/** Shards a run is worth. Depth counts most, so even a short run pays for something. */
export function shardReport(run: { sectorId: number; floor: number; enemiesDefeated: number; corruption: number; victory: boolean; lab: LabBonuses }): ShardReport {
  const cleared = run.sectorId === 0 ? 0 : sectorPosition(run.sectorId).index - 1;
  const base = 20;
  const depth = run.sectorId === 0 ? 0 : (cleared * 6 + run.floor) * 3;
  const kills = run.enemiesDefeated * 3;
  const sectors = (cleared + (run.victory ? 1 : 0)) * 20;
  const victory = run.victory ? 50 : 0;
  const multiplier = (CORRUPTION_LEVELS.find(c => c.level === run.corruption)?.shardMultiplier ?? 1) * (1 + run.lab.SALVAGE / 100);
  return { base, depth, kills, sectors, victory, multiplier, total: Math.round((base + depth + kills + sectors + victory) * multiplier) };
}
