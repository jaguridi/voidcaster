// ============================================================================
// VOIDCASTER v3 — reward, shop and implant rolls (SPEC §4.1).
// Everything is seeded: the same Rng always produces the same offers, so a
// reload never rerolls a merchant or a reward screen.
// ============================================================================

import {
  Card,
  CardRarity,
  CyberwareImplant,
  EncounterTier,
  EnergyType,
  ExpansionId,
  ShopInventory,
  Weapon
} from '../types/game';
import { Rng } from '../engine/rng';
import { CARD_DATABASE, createCardInstance } from './cards';
import { CHARACTER_CLASSES } from './classes';
import { IMPLANTS_DATABASE } from './implants';
import { WEAPONS } from './weapons';
import { inPool } from './stories';

const RARITY_ORDER: CardRarity[] = ['COMMON', 'UNCOMMON', 'RARE', 'LEGENDARY'];

/** COMMON / UNCOMMON / RARE / LEGENDARY weights per encounter tier. */
const RARITY_WEIGHTS: Record<EncounterTier, number[]> = {
  NORMAL: [55, 32, 11, 2],
  ELITE: [30, 40, 25, 5],
  BOSS: [10, 40, 40, 10]
};

/** Merchant stock leans one step richer than a normal combat reward. */
const SHOP_RARITY_WEIGHTS = [35, 35, 25, 5];

const AFFINITY_WEIGHT_PRIMARY = 3;
const AFFINITY_WEIGHT_NEUTRAL = 1.5;
const AFFINITY_WEIGHT_OTHER = 0.35;

const SHOP_CARD_COUNT = 5;
const SHOP_IMPLANT_COUNT = 2;

/** v4: share of merchant visits that offer no weapon at all (SPEC-v4 §5). */
const SHOP_NO_WEAPON_CHANCE = 0.3;

/**
 * Story implants (`ECHO_*`) are only granted by the Echo-4 chain: they must
 * never show up as loot or merchant stock (SPEC-v4 §3).
 */
const STORY_IMPLANT_PREFIX = 'ECHO';

function isStoryImplant(implant: CyberwareImplant): boolean {
  return implant.id.indexOf(STORY_IMPLANT_PREFIX) === 0;
}

/** Every card that may show up as loot: no malware, ever. */
const REWARD_POOL: Card[] = Object.keys(CARD_DATABASE)
  .map(baseId => CARD_DATABASE[baseId])
  .filter(card => card.type !== 'MALWARE');

function primaryEnergyOf(classId: string): EnergyType {
  const characterClass = CHARACTER_CLASSES.find(c => c.id === classId);
  return characterClass ? characterClass.primaryEnergy : 'NEUTRAL';
}

function affinityWeight(card: Card, primary: EnergyType): number {
  if (card.energyType === primary) return AFFINITY_WEIGHT_PRIMARY;
  if (card.energyType === 'NEUTRAL') return AFFINITY_WEIGHT_NEUTRAL;
  return AFFINITY_WEIGHT_OTHER;
}

function rollRarity(rng: Rng, weights: number[]): CardRarity {
  return rng.weighted(RARITY_ORDER.map((rarity, index) => ({ item: rarity, weight: weights[index] })));
}

function pickCard(rng: Rng, candidates: Card[], primary: EnergyType): Card {
  return rng.weighted(candidates.map(card => ({ item: card, weight: affinityWeight(card, primary) })));
}

/**
 * Class-affinity weighted pick over an arbitrary candidate list. Exported so
 * `transformCard` (SPEC-v4 §1) uses exactly the same weights as a reward roll.
 */
export function pickCardByAffinity(rng: Rng, candidates: Card[], classId: string): Card {
  return pickCard(rng, candidates, primaryEnergyOf(classId));
}

/**
 * Draws `count` distinct cards (by baseId) weighted by class affinity and the
 * rarity table of the encounter tier. Returns fresh instances.
 */
function drawCards(rng: Rng, classId: string, weights: number[], count: number, expansions: ExpansionId[]): Card[] {
  const pool = REWARD_POOL.filter(card => inPool(card, expansions));
  const primary = primaryEnergyOf(classId);
  const used = new Set<string>();
  const picked: Card[] = [];

  for (let i = 0; i < count; i++) {
    const rarity = rollRarity(rng, weights);
    let candidates = pool.filter(card => card.rarity === rarity && !used.has(card.baseId));
    if (candidates.length === 0) {
      candidates = pool.filter(card => !used.has(card.baseId));
    }
    if (candidates.length === 0) break;

    const card = pickCard(rng, candidates, primary);
    used.add(card.baseId);
    picked.push(createCardInstance(card.baseId));
  }

  return picked;
}

export function generateCardRewards(
  rng: Rng,
  classId: string,
  tier: EncounterTier,
  count: number = 3,
  expansions: ExpansionId[] = []
): Card[] {
  return drawCards(rng, classId, RARITY_WEIGHTS[tier] || RARITY_WEIGHTS.NORMAL, count, expansions);
}

/** Elite / boss victories: implants the player does not own yet. */
export function generateImplantChoices(
  rng: Rng,
  ownedImplantIds: string[],
  count: number = 2,
  expansions: ExpansionId[] = []
): CyberwareImplant[] {
  const owned = new Set(ownedImplantIds);
  const pool = Object.keys(IMPLANTS_DATABASE)
    .map(id => IMPLANTS_DATABASE[id])
    .filter(implant => !owned.has(implant.id) && !isStoryImplant(implant) && inPool(implant, expansions));
  return rng.shuffle(pool).slice(0, count);
}

/**
 * v4 — one weapon offer per merchant visit: 30% of visits offer none, and the
 * offer never repeats the weapon the player is already carrying (SPEC-v4 §5).
 */
export function rollShopWeapon(rng: Rng, currentWeaponId?: string, expansions: ExpansionId[] = []): Weapon | null {
  if (rng.chance(SHOP_NO_WEAPON_CHANCE)) return null;
  const pool = Object.keys(WEAPONS)
    .map(id => WEAPONS[id])
    .filter(weapon => weapon.id !== currentWeaponId && inPool(weapon, expansions));
  if (pool.length === 0) return null;
  return rng.pick(pool);
}

/**
 * Merchant stock: 5 cards (at least one RARE or LEGENDARY), 2 implants the
 * player does not own and (70% of visits) one weapon that is not the one in
 * hand. Generated once per visit and persisted by GameContext; `enchantOffers`
 * starts empty and GameContext fills it lazily, per deck card.
 */
export function generateShopInventory(
  rng: Rng,
  classId: string,
  ownedImplantIds: string[],
  currentWeaponId?: string,
  expansions: ExpansionId[] = []
): ShopInventory {
  const cards = drawCards(rng, classId, SHOP_RARITY_WEIGHTS, SHOP_CARD_COUNT, expansions);

  const hasHighRarity = cards.some(card => card.rarity === 'RARE' || card.rarity === 'LEGENDARY');
  if (!hasHighRarity && cards.length > 0) {
    const used = new Set(cards.map(card => card.baseId));
    const primary = primaryEnergyOf(classId);
    const premium = REWARD_POOL.filter(
      card => inPool(card, expansions) && (card.rarity === 'RARE' || card.rarity === 'LEGENDARY') && !used.has(card.baseId)
    );
    if (premium.length > 0) {
      cards[cards.length - 1] = createCardInstance(pickCard(rng, premium, primary).baseId);
    }
  }

  // The weapon roll comes last on purpose: adding it does not shift the card or
  // implant offers a given seed used to produce in v3.
  return {
    cards,
    implants: generateImplantChoices(rng, ownedImplantIds, SHOP_IMPLANT_COUNT, expansions),
    weapon: rollShopWeapon(rng, currentWeaponId, expansions),
    enchantOffers: {}
  };
}
