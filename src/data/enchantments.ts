// ============================================================================
// VOIDCASTER v4 — card enchantments and transformation (SPEC-v4 §1).
//
// Enchantments are DATA TRANSFORMS baked into a card instance: the engine has
// no enchantment logic at all. `applyEnchantment` rewrites the card's own
// fields, records the id in `card.enchantment` for display/validation and
// regenerates the description through `describeCard`, so the printed text can
// never drift from what the engine resolves (same discipline as SPEC-v3 §0.1).
//
// A card holds at most one enchantment: `canEnchant` is false for a card that
// already carries one, and false for MALWARE in every case.
// ============================================================================

import {
  Card,
  CardKeyword,
  EnchantmentDefinition,
  EnchantmentId,
  ExpansionId,
  StatusEffectState
} from '../types/game';
import { Rng } from '../engine/rng';
import { CARD_DATABASE, ENCHANTMENT_LABEL, cloneDeployable, createCardInstance, describeCard } from './cards';
import { pickCardByAffinity } from './rewards';
import { inPool } from './stories';

/** Forge prices (SPEC-v4 §1); the ×1.3 corruption surcharge is applied by the UI/context. */
export const ENCHANT_PRICE = 50;
export const TRANSFORM_PRICE = 30;

export const ENCHANTMENT_IDS: EnchantmentId[] = [
  'ENCH_DAMAGE',
  'ENCH_SHIELD',
  'ENCH_CHEAP',
  'ENCH_DRAW',
  'ENCH_RETAIN',
  'ENCH_PIERCE',
  'ENCH_VULNERABLE',
  'ENCH_ENERGY',
  'ENCH_AREA',
  'ENCH_SIPHON'
];

/** Names come from `cards.ts` so the card text and the forge always agree. */
export const ENCHANTMENTS: Record<EnchantmentId, EnchantmentDefinition> = {
  ENCH_DAMAGE: {
    id: 'ENCH_DAMAGE',
    name: ENCHANTMENT_LABEL.ENCH_DAMAGE,
    description: '+3 de daño por impacto.',
    icon: 'Crosshair'
  },
  ENCH_SHIELD: {
    id: 'ENCH_SHIELD',
    name: ENCHANTMENT_LABEL.ENCH_SHIELD,
    description: '+4 de Escudo.',
    icon: 'Shield'
  },
  ENCH_CHEAP: {
    id: 'ENCH_CHEAP',
    name: ENCHANTMENT_LABEL.ENCH_CHEAP,
    description: 'Cuesta 1 de Energía menos.',
    icon: 'BatteryCharging'
  },
  ENCH_DRAW: {
    id: 'ENCH_DRAW',
    name: ENCHANTMENT_LABEL.ENCH_DRAW,
    description: 'Roba 1 carta adicional al jugarla.',
    icon: 'Layers'
  },
  ENCH_RETAIN: {
    id: 'ENCH_RETAIN',
    name: ENCHANTMENT_LABEL.ENCH_RETAIN,
    description: 'Gana Retener: no se descarta al final del turno.',
    icon: 'Bookmark'
  },
  ENCH_PIERCE: {
    id: 'ENCH_PIERCE',
    name: ENCHANTMENT_LABEL.ENCH_PIERCE,
    description: 'Gana Perforante: ignora el Escudo del objetivo.',
    icon: 'Target'
  },
  ENCH_VULNERABLE: {
    id: 'ENCH_VULNERABLE',
    name: ENCHANTMENT_LABEL.ENCH_VULNERABLE,
    description: 'Aplica 1 de Vulnerable adicional a su objetivo.',
    icon: 'Scan'
  },
  ENCH_ENERGY: {
    id: 'ENCH_ENERGY',
    name: ENCHANTMENT_LABEL.ENCH_ENERGY,
    description: 'Gana 1 de Energía al jugarla, pero se agota (Purga).',
    icon: 'Zap'
  },
  ENCH_AREA: {
    id: 'ENCH_AREA',
    name: ENCHANTMENT_LABEL.ENCH_AREA,
    description: 'Golpea a todos los enemigos con el 75% del daño.',
    icon: 'Waves'
  },
  ENCH_SIPHON: {
    id: 'ENCH_SIPHON',
    name: ENCHANTMENT_LABEL.ENCH_SIPHON,
    description: 'Gana Sifón: te cura el 30% del daño causado a la salud.',
    icon: 'Droplets'
  }
};

// ----------------------------------------------------------------------------
// Applicability
// ----------------------------------------------------------------------------

function hasKeyword(card: Card, keyword: CardKeyword): boolean {
  return !!card.keywords && card.keywords.indexOf(keyword) >= 0;
}

function targetsEnemies(card: Card): boolean {
  return card.target === 'ENEMY' || card.target === 'ALL_ENEMIES';
}

/** SPEC-v4 §1, "applies to" column. */
export function canEnchant(card: Card, id: EnchantmentId): boolean {
  if (!card) return false;
  // MALWARE is never playable, so it can never be enchanted.
  if (card.type === 'MALWARE') return false;
  // One enchantment per card.
  if (card.enchantment) return false;

  switch (id) {
    case 'ENCH_DAMAGE':
      return !!card.damage;
    case 'ENCH_SHIELD':
      return !!card.shield;
    case 'ENCH_CHEAP':
      return card.energyCost >= 1;
    case 'ENCH_DRAW':
      return true;
    case 'ENCH_RETAIN':
      return !hasKeyword(card, 'RETAIN');
    case 'ENCH_PIERCE':
      return card.type === 'ATTACK' && !hasKeyword(card, 'PIERCE');
    case 'ENCH_VULNERABLE':
      return targetsEnemies(card);
    case 'ENCH_ENERGY':
      return !hasKeyword(card, 'PURGE');
    case 'ENCH_AREA':
      return card.type === 'ATTACK' && card.target === 'ENEMY' && (card.damage ?? 0) >= 6;
    case 'ENCH_SIPHON':
      return card.type === 'ATTACK' && !hasKeyword(card, 'SIPHON');
    default:
      return false;
  }
}

// ----------------------------------------------------------------------------
// Application
// ----------------------------------------------------------------------------

function withKeyword(card: Card, keyword: CardKeyword): CardKeyword[] {
  const keywords = card.keywords ? [...card.keywords] : [];
  if (keywords.indexOf(keyword) < 0) keywords.push(keyword);
  return keywords;
}

function copyStatuses(list: StatusEffectState[] | undefined): StatusEffectState[] {
  return list ? list.map(s => ({ ...s })) : [];
}

/**
 * Returns a NEW card object with the enchantment baked into its fields. The
 * instance id is preserved (it is the same physical copy in the deck), the
 * enchantment id is stored and the description is regenerated.
 */
export function applyEnchantment(card: Card, id: EnchantmentId): Card {
  if (!canEnchant(card, id)) return card;

  const next: Card = {
    ...card,
    keywords: card.keywords ? [...card.keywords] : undefined,
    statusesApplied: card.statusesApplied ? copyStatuses(card.statusesApplied) : undefined,
    selfStatusesApplied: card.selfStatusesApplied ? copyStatuses(card.selfStatusesApplied) : undefined,
    conditionalBonus: card.conditionalBonus ? { ...card.conditionalBonus } : undefined,
    comboBonus: card.comboBonus ? { ...card.comboBonus } : undefined,
    deployable: cloneDeployable(card.deployable),
    enchantment: id
  };

  switch (id) {
    case 'ENCH_DAMAGE':
      next.damage = (card.damage ?? 0) + 3;
      break;
    case 'ENCH_SHIELD':
      next.shield = (card.shield ?? 0) + 4;
      break;
    case 'ENCH_CHEAP':
      next.energyCost = Math.max(0, card.energyCost - 1);
      break;
    case 'ENCH_DRAW':
      next.drawCards = (card.drawCards ?? 0) + 1;
      break;
    case 'ENCH_RETAIN':
      next.keywords = withKeyword(card, 'RETAIN');
      break;
    case 'ENCH_PIERCE':
      next.keywords = withKeyword(card, 'PIERCE');
      break;
    case 'ENCH_VULNERABLE': {
      const statuses = copyStatuses(card.statusesApplied);
      const existing = statuses.find(s => s.type === 'VULNERABLE');
      if (existing) existing.value += 1;
      else statuses.push({ type: 'VULNERABLE', value: 1 });
      next.statusesApplied = statuses;
      break;
    }
    case 'ENCH_ENERGY':
      next.energyGain = (card.energyGain ?? 0) + 1;
      next.keywords = withKeyword(card, 'PURGE');
      break;
    case 'ENCH_AREA':
      next.target = 'ALL_ENEMIES';
      next.damage = Math.round((card.damage ?? 0) * 0.75);
      break;
    case 'ENCH_SIPHON':
      next.keywords = withKeyword(card, 'SIPHON');
      break;
    default:
      break;
  }

  next.description = describeCard(next);
  return next;
}

/**
 * `count` distinct enchantments that apply to this card (fewer when not enough
 * of them do). Rolled once per merchant visit and persisted by GameContext in
 * `ShopInventory.enchantOffers` so a reload never rerolls the offer.
 */
export function rollEnchantmentOffers(rng: Rng, card: Card, count: number = 3): EnchantmentDefinition[] {
  const applicable = ENCHANTMENT_IDS.filter(id => canEnchant(card, id));
  return rng
    .shuffle(applicable)
    .slice(0, Math.max(0, count))
    .map(id => ENCHANTMENTS[id]);
}

// ----------------------------------------------------------------------------
// Transformation
// ----------------------------------------------------------------------------

/**
 * A fresh instance of a DIFFERENT card of the same rarity, weighted by class
 * affinity exactly like a reward roll. Never MALWARE; level and enchantment are
 * not carried over (SPEC-v4 §1).
 */
export function transformCard(rng: Rng, card: Card, classId: string, expansions: ExpansionId[] = []): Card {
  const pool = Object.keys(CARD_DATABASE)
    .map(baseId => CARD_DATABASE[baseId])
    .filter(candidate => candidate.type !== 'MALWARE' && candidate.baseId !== card.baseId && inPool(candidate, expansions));

  const sameRarity = pool.filter(candidate => candidate.rarity === card.rarity);
  const candidates = sameRarity.length > 0 ? sameRarity : pool;
  if (candidates.length === 0) return card;

  return createCardInstance(pickCardByAffinity(rng, candidates, classId).baseId);
}
