// ============================================================================
// VOIDCASTER v4 — headless balance simulator (docs/SIM-SPEC.md)
// ----------------------------------------------------------------------------
// Runs full seeded runs (3 sectors x 6 floors) with a competent tactical bot and
// reports win rates, fight lengths and HP loss per encounter tier.
//
// It deliberately does NOT import React or GameContext: it re-implements the run
// loop on top of the same data generators and the same seeding scheme
//   floor layout   -> createRng(hashSeed(seed, sectorId, floor))
//   node uses      -> createRng(hashSeed(seed, sectorId, floor, nodeId)).fork(label)
// so its numbers describe the real game (SPEC-v3 section 6).
//
// v4 additions (SPEC-v4 sections 1-5, mirrored from GameContext):
//   - story flags: the Echo-4 chain drives floor generation, the boss variants
//     and the epilogue; `setFlags` / `weaponDamageDelta` are applied like the
//     context does and options hidden by `requires` are never chosen.
//   - alert: completing a COMBAT/ELITE/EVENT node while another one of the same
//     floor is already completed raises the alert by 1 (cap 5, reset per sector);
//     `instantiateEncounter` scales the enemies by it.
//   - deployables: the bot plays them while the field has room (capacity 2).
//   - forge: enchant / transform / weapon purchases at every merchant visit.
//
// Usage
//   node scripts/run-ts.cjs scripts/simulate.ts -- [flags]
//     --runs N            runs per (class x corruption x policy) cell   [100]
//     --classes all|A,B   class ids or short names                      [all]
//     --corruption 0,2,5  corruption levels                             [0,2,5]
//     --policy prudent,sweep                                            [both]
//     --seed N            base seed                                     [1000]
//     --json PATH         write the full result set as JSON
//     --verbose           one line per run
//     --no-selfcheck      skip the determinism assertion
//     --max-rounds N      rounds before a fight is censored             [60]
//     --trace N           dump the combat log of the first N fights     [0]
// ============================================================================

import * as fs from 'node:fs';
import * as path from 'node:path';

import { CombatEngine, IntentPreview, type ResonanceStats } from '../src/engine/CombatEngine';
import { Rng, createRng, hashSeed } from '../src/engine/rng';
import { stackDecay } from '../src/engine/statusDecay';
import { ParticleFX } from '../src/fx/ParticleSystem';
import { pactOffers, cardTags, getExposure, analyzeResonance, type ResonanceLoadout } from '../src/data/resonances';
import { buildAction, buildCardBonus, buildWeaponBonus } from './build-policy';
import { ARCHETYPES, archetypeFactor, archetypesFor, type Archetype } from './archetypes';
import { assertIsolated, expertTurn } from './planner';

import { CHARACTER_CLASSES } from '../src/data/classes';
import { CARD_DATABASE, createCardInstance, upgradeCard } from '../src/data/cards';
import { FORCED_IMPLOSION_PER_STACK, IMPLOSION_DAMAGE, PRESSURE_LIMIT, SYMBIOSIS_CORROSION, SYMBIOSIS_HEAL, SYMBIOSIS_PRESSURE, VENT_PER_ENERGY, WINDING_ENERGY } from '../src/engine/dynamics';
import { generateFloorChoices } from '../src/data/sectors';
import {
  enemyFactors,
  getEncountersForSector,
  getEncounterRewards,
  instantiateEncounter,
  resolveEncounterVariant
} from '../src/data/encounters';
import { generateCardRewards, generateImplantChoices, generateShopInventory } from '../src/data/rewards';
import { MAX_LEVEL, getLevelForXp, rollTalentChoices } from '../src/data/talents';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { STORY_EVENTS } from '../src/data/events';
import { StoryId, combatRulesFor, isFinalEncounter, nextSectorId, runExpansions, storyById } from '../src/data/stories';
import { resolveClass, subclassById, subclassesOf } from '../src/data/subclasses';
import { LabBonuses, LabLevels, labBonuses } from '../src/data/metaUpgrades';
import { START_CREDITS, equipClass, lastBreathHp, openingOffers, openingXp, overclockWeapon, startingDeck, startingImplants } from '../src/engine/runRules';
import { HOSTILITY } from '../src/data/hostility';
import { labAtShare } from './lab-plan';
import { flagConditionHolds } from '../src/data/story';
import {
  ENCHANT_PRICE,
  TRANSFORM_PRICE,
  applyEnchantment,
  rollEnchantmentOffers,
  transformCard
} from '../src/data/enchantments';

import {
  Card,
  CharacterClass,
  CyberwareImplant,
  EncounterDefinition,
  EncounterTier,
  Enemy,
  EnergyType,
  ExpansionId,
  SectorNode,
  StatusEffectType,
  StoryEventOption,
  StoryFlags,
  Talent,
  Weapon
} from '../src/types/game';

// ============================================================================
// 0. Headless neutralisation of presentation-only side effects
// ----------------------------------------------------------------------------
// ParticleFX buffers floating texts / sparks in unbounded arrays that only the
// render loop drains. Thousands of simulated fights would leak hundreds of MB,
// so the spawners are stubbed here (in the script, never in src/**).
// ============================================================================

const fx = ParticleFX as unknown as Record<string, unknown>;
const noop = () => undefined;
fx.cue = noop;
fx.addDamageText = noop;
fx.spawnImpactSparks = noop;
fx.spawnShieldRipple = noop;
fx.spawnLaserBeam = noop;

// ============================================================================
// 1. CLI
// ============================================================================

const DEFAULT_MAX_ROUNDS = 60;
const DECK_SIZE_CAP = 16;
const REST_HEAL_FRACTION = 0.3;
const SECTOR_TRANSITION_HEAL_FRACTION = 0.1; // mirrors GameContext.advanceFloor (v4: 0.15 -> 0.10)
const UPGRADE_COST = 35;
const CORRUPTION_PRICE_LEVEL = 3;
const CORRUPTION_PRICE_MULTIPLIER = 1.3;
const FLOORS_PER_SECTOR = 6;

// --- v4 ---------------------------------------------------------------------
/** SPEC-v4 §4: alert cap and the node types whose completion can raise it. */
const MAX_ALERT = 5;
const ALERT_NODE_TYPES: SectorNode['type'][] = ['COMBAT', 'ELITE', 'EVENT'];
/** SPEC-v4 §2: `CombatEngine.MAX_DEPLOYABLES`. */
const MAX_DEPLOYED = 2;
/** Credits the bot keeps on hand before it will pay for an enchant / transform. */
const ENCHANT_BUDGET = 80;
const TRANSFORM_BUDGET = 60;
/** A card is only worth rerolling when it is this much worse than the deck. */
const TRANSFORM_UTILITY_RATIO = 0.6;
const DEFAULT_WEAPON_COST = 90;

/** `adaptive` takes the optional fights only while healthy, like most people do. */
type PolicyName = 'prudent' | 'sweep' | 'adaptive';
type BotName = 'casual' | 'expert';

interface Options {
  pacts: boolean;
  pactMode: 'legacy' | 'adaptive';
  buildAware: boolean;
  runs: number;
  classes: string[];
  corruptions: number[];
  policies: PolicyName[];
  seed: number;
  json: string | null;
  verbose: boolean;
  selfCheck: boolean;
  maxRounds: number;
  trace: number;
  /** Archetype ids to force (`--decks all`); [null] keeps the generic drafting. */
  decks: (string | null)[];
  bot: BotName;
  /** Share (0–1) of the permanent Laboratory upgrades owned at the start. */
  meta: number;
  /** Which story the runs follow. */
  story: StoryId;
  /** Specialization ids to play, `base` for none, `all` for the class and both of its specializations. */
  subclass: string;
  hostility: string;
  /** How cards are chosen: `score` = a fixed formula, `trial` = tries each option in practice fights. */
  draft: 'score' | 'trial';
}

/** > 0 while `--trace N` still has fights left to dump (debugging aid). */
let traceBudget = 0;

/** Accepts `--flag value`, `--flag=value` and a leading `--` separator. */
function parseArgs(argv: string[]): Options {
  const tokens = argv.filter(a => a !== '--');
  const raw: Record<string, string | boolean> = {};

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token.startsWith('--')) continue;
    const eq = token.indexOf('=');
    if (eq > 0) {
      raw[token.slice(2, eq)] = token.slice(eq + 1);
      continue;
    }
    const key = token.slice(2);
    const next = tokens[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      raw[key] = next;
      i++;
    } else {
      raw[key] = true;
    }
  }

  const str = (key: string, fallback: string): string =>
    typeof raw[key] === 'string' ? (raw[key] as string) : fallback;
  const num = (key: string, fallback: number): number => {
    const v = raw[key];
    if (typeof v !== 'string') return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  const flag = (key: string): boolean => raw[key] === true || raw[key] === 'true';

  const classArg = str('classes', 'all').trim();
  const classes =
    classArg === '' || classArg.toLowerCase() === 'all'
      ? CHARACTER_CLASSES.map(c => c.id)
      : classArg
          .split(',')
          .map(s => resolveClassId(s.trim()))
          .filter((s): s is string => !!s);

  const corruptions = str('corruption', '0,2,5')
    .split(',')
    .map(s => Number(s.trim()))
    .filter(n => Number.isFinite(n));

  const policies = str('policy', 'prudent,sweep')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter((s): s is PolicyName => s === 'prudent' || s === 'sweep' || s === 'adaptive');

  return {
    runs: Math.max(1, Math.round(num('runs', 100))),
    pacts: flag('pacts'),
    pactMode: str('pact-mode', 'adaptive') === 'legacy' ? 'legacy' : 'adaptive',
    buildAware: flag('build-aware'),
    classes: classes.length > 0 ? classes : CHARACTER_CLASSES.map(c => c.id),
    corruptions: corruptions.length > 0 ? corruptions : [0, 2, 5],
    policies: policies.length > 0 ? policies : ['prudent', 'sweep'],
    seed: Math.round(num('seed', 1000)),
    json: typeof raw.json === 'string' ? (raw.json as string) : null,
    verbose: flag('verbose'),
    selfCheck: !flag('no-selfcheck'),
    maxRounds: Math.max(5, Math.round(num('max-rounds', DEFAULT_MAX_ROUNDS))),
    trace: Math.max(0, Math.round(num('trace', 0))),
    decks: str('decks', '') === '' ? [null] : str('decks', '') === 'all' ? ARCHETYPES.map(a => a.id) : str('decks', '').split(',').map(d => d.trim()),
    bot: str('bot', 'casual') === 'expert' ? 'expert' : 'casual',
    meta: Math.max(0, Math.min(1, num('meta', 0))),
    story: str('story', 'CORE').toUpperCase() as StoryId,
    subclass: str('subclass', 'base'),
    hostility: str('hostility', ''),
    draft: str('draft', 'score') === 'trial' ? 'trial' : 'score'
  };
}

/** Matches a class by id, by name or by a unique prefix. */
function resolveClassId(input: string): string | null {
  if (!input) return null;
  const needle = input.toUpperCase().replace(/[\s-]/g, '_');
  const exact = CHARACTER_CLASSES.find(c => c.id.toUpperCase() === needle);
  if (exact) return exact.id;
  const partial = CHARACTER_CLASSES.find(
    c => c.id.toUpperCase().startsWith(needle) || c.name.toUpperCase().startsWith(input.toUpperCase())
  );
  return partial ? partial.id : null;
}

// ============================================================================
// 2. Card utility (shared by reward, rest, shop and deck-average heuristics)
// ============================================================================

/** Value of one stack of a status applied to an enemy. */
const ENEMY_STATUS_VALUE: Partial<Record<StatusEffectType, number>> = {
  BURN: 2.0,
  CORROSION: 1.8,
  VULNERABLE: 2.2,
  SHOCK: 2.6,
  WEAK: 1.8,
  STUN: 9.0,
  PRESSURE: 1.7,
  CLOAK: 0,
  OVERCLOCK: 0
};

/** Value of one stack of a status applied to the player. */
const SELF_STATUS_VALUE: Partial<Record<StatusEffectType, number>> = {
  CLOAK: 5.0,
  FOCUS: 4.0,
  REGENERATION: 2.5,
  OVERCLOCK: 1.0,
  THORNS: 1.2,
  BURN: -2.5,
  CORROSION: -2.2,
  SHOCK: -2.0,
  WEAK: -2.0,
  VULNERABLE: -2.0,
  PRESSURE: -1.6
};

/** Rough number of enemies an ALL_ENEMIES card is expected to hit. */
const AREA_MULTIPLIER = 1.6;

const SHIELD_WEIGHT = 0.85;
const HEAL_WEIGHT = 0.9;
const HP_COST_WEIGHT = 1.6;
const DRAW_WEIGHT = 4.0;
const ENERGY_WEIGHT = 6.0;
const PURGE_PENALTY = 3.0;
const RETAIN_BONUS = 1.0;

export interface CardUtilityContext {
  primaryEnergy?: EnergyType;
  loadout?: () => ResonanceLoadout;
  archetype?: Archetype;
  subclass?: string;
}

/**
 * v4 — the value a persistent unit adds over its whole life (SPEC-v4 §2).
 * `damagePerTurn` counts as damage and `shieldPerTurn` / `healPerTurn` as
 * defence, with the same weights the rest of `cardUtility` uses, so a
 * DEPLOYABLE card is comparable with an attack or a shield card. The unit never
 * acts on the turn it is played, hence `turns` actions but a caller-side tempo
 * discount when the bot scores it inside a fight. The two Nano-Mancer subclasses
 * change what a unit is worth: Symbiosis adds Pressure, Corrosion and healing to every
 * action, and the Clockmaker's units act once more, on the spot, and give Energy back.
 */
function deployableValue(card: Card, subclass?: string): number {
  const spec = card.deployable;
  if (!spec) return 0;
  const turns = Math.max(1, spec.turns) + (subclass === 'CLOCKMAKER' ? 1 : 0);

  let value = (spec.damagePerTurn ?? 0) * turns;
  if (subclass === 'ABYSSAL_BREEDER') value += ((ENEMY_STATUS_VALUE.PRESSURE ?? 1) * SYMBIOSIS_PRESSURE + (ENEMY_STATUS_VALUE.CORROSION ?? 1) * SYMBIOSIS_CORROSION + HEAL_WEIGHT * SYMBIOSIS_HEAL) * turns;
  value += (spec.shieldPerTurn ?? 0) * turns * SHIELD_WEIGHT;
  value += (spec.healPerTurn ?? 0) * turns * HEAL_WEIGHT;
  if (spec.targetStatusPerTurn) {
    const st = spec.targetStatusPerTurn;
    value += (ENEMY_STATUS_VALUE[st.type] ?? 1) * st.value * turns;
  }
  if (spec.selfStatusPerTurn) {
    const st = spec.selfStatusPerTurn;
    value += (SELF_STATUS_VALUE[st.type] ?? 1) * st.value * turns;
  }
  return value;
}

/**
 * Data-driven "how much do I want this card in my deck" score, normalised by
 * energy cost. Everything the engine can read off a Card contributes; nothing is
 * keyed by baseId. Rewards, rest upgrades and shop purchases all use this so the
 * heuristics never disagree with each other.
 */
export function cardUtility(card: Card, ctx: CardUtilityContext = {}): number {
  const hits = Math.max(1, card.hits ?? 1);
  const area = card.target === 'ALL_ENEMIES' ? AREA_MULTIPLIER : 1;
  const keywords = card.keywords ?? [];
  const damage = (card.damage ?? 0) * hits;

  let raw = damage * area;

  // Keyword riders scale with the damage they modify.
  if (keywords.includes('PIERCE')) raw += damage * 0.25 * area;
  if (keywords.includes('SIPHON')) raw += damage * 0.4 * area;
  if (keywords.includes('EXECUTE')) raw += damage * 0.3 * area;
  if (keywords.includes('COMBO')) {
    const combo = card.comboBonus;
    if (combo) {
      raw += (combo.damage ?? 0) * hits * area * 0.7;
      raw += (combo.shield ?? 0) * SHIELD_WEIGHT * 0.7;
      raw += (combo.draw ?? 0) * DRAW_WEIGHT * 0.7;
    }
  }
  if (card.conditionalBonus) {
    // Conditional, so half weight.
    raw += (card.conditionalBonus.bonusDamage ?? 0) * hits * area * 0.5;
    const mult = card.conditionalBonus.multiplier ?? 1;
    if (mult > 1) raw += damage * (mult - 1) * area * 0.5;
  }

  raw += (card.shield ?? 0) * SHIELD_WEIGHT;
  raw += (card.drawCards ?? 0) * DRAW_WEIGHT;
  raw += (card.energyGain ?? 0) * ENERGY_WEIGHT;
  raw += (card.healOnKill ?? 0) * 1.5;
  raw += deployableValue(card, ctx.subclass) + (card.deployable && ctx.subclass === 'CLOCKMAKER' ? WINDING_ENERGY * ENERGY_WEIGHT : 0);

  const heal = card.heal ?? 0;
  if (heal > 0) raw += heal * HEAL_WEIGHT * (card.healOnlyWhenLowHp ? 0.6 : 1);
  else if (heal < 0) raw -= Math.abs(heal) * HP_COST_WEIGHT;

  for (const st of card.statusesApplied ?? []) {
    raw += (ENEMY_STATUS_VALUE[st.type] ?? 1) * st.value * area;
  }
  for (const st of card.selfStatusesApplied ?? []) {
    raw += (SELF_STATUS_VALUE[st.type] ?? 1) * st.value;
  }

  // Custom effects the data cannot express as plain fields.
  switch (card.customEffectId) {
    case 'FIREWALL':
      raw += 4;
      break;
    case 'SYSTEM_PURGE':
      raw += 3;
      break;
    case 'GLITCH_CASCADE':
      raw += 5;
      break;
    case 'SCRAP_MAGNET':
      raw += 1.5;
      break;
    case 'IMPLODE':
      raw += 9;
      break;
    case 'TRANSFER_PRESSURE':
      raw += 7;
      break;
    case 'REWIND':
      raw += 9;
      break;
    case 'RECALL':
      raw += 7;
      break;
    default:
      break;
  }

  raw += (card.vent ?? 0) * 1.1;
  // An echo is the same card again, for free, a turn later.
  if (keywords.includes('ECHO')) raw *= 1.75;

  if (keywords.includes('PURGE')) raw -= PURGE_PENALTY;
  if (keywords.includes('RETAIN')) raw += RETAIN_BONUS;

  // Energy is the scarce resource: normalise. +1 keeps 0-cost cards finite.
  let utility = raw / (card.energyCost + 1);

  if (ctx.primaryEnergy) {
    if (card.energyType === ctx.primaryEnergy) utility *= 1.12;
    else if (card.energyType !== 'NEUTRAL') utility *= 0.9;
  }

  if (ctx.archetype) utility *= archetypeFactor(ctx.archetype, card);

  return utility + (ctx.loadout ? buildCardBonus(card, ctx.loadout()) : 0);
}

function deckAverageUtility(deck: Card[], ctx: CardUtilityContext): number {
  if (deck.length === 0) return 0;
  let total = 0;
  for (const card of deck) total += cardUtility(card, ctx);
  return total / deck.length;
}

// ============================================================================
// 3. Talent and implant priorities
// ----------------------------------------------------------------------------
// SIM-SPEC references "the class priority list below" but the document does not
// contain one, so these tables are the simulator's own (documented in the
// report). Higher score wins; ties break on the order rollTalentChoices returned.
// ============================================================================

const GENERIC_TALENT_SCORE: Record<string, number> = {
  MAX_ENERGY_UP: 100,
  DRAW_UP: 85,
  FIRST_CARD_DISCOUNT: 70,
  WEAPON_COOLDOWN_DOWN: 66,
  SHIELD_RETENTION: 60,
  MAX_HP_UP: 54,
  WEAPON_POWER_UP: 50,
  START_SHIELD: 45,
  UNSPENT_ENERGY_SHIELD: 40,
  // Only offered when the run carries that expansion.
  PRESSURE_AMPLIFY: 72,
  ECHO_POWER: 64,
  ECHO_DRAW: 62,
  IMPLOSION_AREA: 52
};

const CLASS_TALENT_SCORE: Record<string, Record<string, number>> = {
  CYBER_OPERATIVE: {
    EXECUTE_THRESHOLD_UP: 72,
    VULNERABLE_BONUS_DAMAGE: 62,
    PIERCE_APPLY_WEAK: 55,
    KILL_CLOAK: 50,
    EVADE_DRAW: 48
  },
  EXO_DREADNOUGHT: {
    SHIELD_CARD_BONUS: 75,
    BURN_AMPLIFY: 68,
    SHIELDED_THORNS: 58,
    HP_DAMAGE_OVERCLOCK: 45
  },
  NANO_MANCER: {
    PROTOCOL_DRAW: 74,
    CORROSION_AMPLIFY: 72,
    CORROSION_SPREAD: 55,
    REGEN_START: 50
  },
  VOID_STALKER: {
    SIPHON_AMPLIFY: 66,
    SACRIFICE_OVERCLOCK: 62,
    LOW_HP_ENERGY: 60,
    SACRIFICE_DISCOUNT: 58
  }
};

/**
 * How much of the deck feeds the expansion mechanics. Their talents and implants only pay off
 * with sources behind them, and nobody takes "+1 Pressure" with a deck that applies none.
 */
interface Support { pressure: number; echo: number }

function supportOf(deck: Card[], weapon: Weapon, subclass?: string): Support {
  const count = (f: (c: Card) => boolean) => deck.filter(f).length;
  const units = count(c => !!c.deployable);
  const passive = subclass === 'HARPOONER' || subclass === 'BATHYNAUT' ? 2 : subclass === 'ABYSSAL_BREEDER' ? units : subclass === 'DROWNED' ? count(isSacrifice) : 0;
  return {
    pressure: count(c => hasEnemyStatus(c, ['PRESSURE']) || c.deployable?.targetStatusPerTurn?.type === 'PRESSURE') + (weapon.statusType === 'PRESSURE' ? 1.5 : 0) + passive,
    echo: count(c => (c.keywords?.includes('ECHO') ?? false) && ((c.damage ?? 0) > 0 || (c.shield ?? 0) > 0)) + (subclass === 'CHRONOSHOOTER' ? 2 : 0)
  };
}

const PRESSURE_EFFECTS = ['PRESSURE_AMPLIFY', 'IMPLOSION_AREA', 'IMPLOSION_SHIELD', 'IMPLOSION_DAMAGE', 'START_PRESSURE'];
const ECHO_EFFECTS = ['ECHO_POWER', 'ECHO_DRAW', 'ECHO_SHIELD'];
/** Full marks from four sources up. */
const supportFactor = (effectId: string, s: Support): number =>
  PRESSURE_EFFECTS.includes(effectId) ? Math.min(1, s.pressure / 4) : ECHO_EFFECTS.includes(effectId) ? Math.min(1, s.echo / 4) : 1;

function talentScore(talent: Talent, classId: string, support: Support, archetype?: Archetype): number {
  if (archetype?.wants.includes(talent.effectId)) return 95;
  const classTable = CLASS_TALENT_SCORE[classId] ?? {};
  return (classTable[talent.effectId] ?? GENERIC_TALENT_SCORE[talent.effectId] ?? 30) * supportFactor(talent.effectId, support);
}

const IMPLANT_SCORE: Record<string, number> = {
  TACTICAL_AUTO_LOADER: 95, // FIRST_ATTACK_DISCOUNT ~ +1 energy every turn
  HOLOGRAM_EMERGENCY_PROJECTION: 88, // a free life
  ADRENAL_SURGE_VALVE: 78, // +8 HP per kill
  NANITE_SUB_DERMAL: 70, // +10 shield every combat
  TITANIUM_ENDO_SKELETON: 64, // +18 max HP once
  REACTIVE_ARMOR_TILES: 58,
  VOID_CORE_SIPHON: 52,
  PLASMA_RECIRCULATOR: 44,
  EMP_SUPERCONDUCTOR: 40,
  PIRATE_DATA_SNIFFER: 30,
  POCKET_WATCH: 68, // one free card per fight
  SPARE_HOUR: 74,
  BALLAST_TANK: 66,
  ABYSSAL_HEART: 60,
  PRESSURE_GAUGE: 56,
  LOOP_RECORDER: 48
};

const IMPLANT_CLASS_BONUS: Record<string, Record<string, number>> = {
  EXO_DREADNOUGHT: { PLASMA_RECIRCULATOR: 30 },
  NANO_MANCER: { EMP_SUPERCONDUCTOR: 28 },
  VOID_STALKER: { VOID_CORE_SIPHON: 26 },
  CYBER_OPERATIVE: { TACTICAL_AUTO_LOADER: 5 }
};

function implantScore(implant: CyberwareImplant, classId: string, support: Support, archetype?: Archetype): number {
  if (archetype?.wants.includes(implant.effectId)) return 110;
  const base = IMPLANT_SCORE[implant.id] ?? 35;
  const bonus = (IMPLANT_CLASS_BONUS[classId] ?? {})[implant.id] ?? 0;
  return (base + bonus) * supportFactor(implant.effectId, support);
}

// ============================================================================
// 4. Tactical bot
// ============================================================================

/** Lightweight mutable copy of the parts of an enemy the damage model needs. */
interface EnemyProxy {
  hp: number;
  maxHp: number;
  shield: number;
  cloak: number;
  vulnerable: number;
  shock: number;
  burn: number;
  corrosion: number;
  pressure: number;
}

function proxyOf(enemy: Enemy): EnemyProxy {
  return {
    hp: enemy.hp,
    maxHp: enemy.maxHp,
    shield: enemy.shield,
    cloak: enemy.statuses.CLOAK ?? 0,
    vulnerable: enemy.statuses.VULNERABLE ?? 0,
    shock: enemy.statuses.SHOCK ?? 0,
    burn: enemy.statuses.BURN ?? 0,
    corrosion: enemy.statuses.CORROSION ?? 0,
    pressure: enemy.statuses.PRESSURE ?? 0
  };
}

/** Player-side modifiers that stay constant while planning one turn. */
interface PlanContext {
  overclock: number;
  weak: boolean;
  playerHp: number;
  playerMaxHp: number;
  vulnerableTalent: number;
  boostEmp: boolean;
  executeUp: boolean;
  cardsPlayedThisTurn: number;
}

function makePlanContext(engine: CombatEngine): PlanContext {
  const s = engine.getState();
  return {
    overclock: s.playerStatuses.OVERCLOCK ?? 0,
    weak: (s.playerStatuses.WEAK ?? 0) > 0,
    playerHp: s.playerHp,
    playerMaxHp: s.playerMaxHp,
    vulnerableTalent: engine.passiveValue('VULNERABLE_BONUS_DAMAGE'),
    boostEmp: engine.hasPassive('BOOST_EMP'),
    executeUp: engine.hasPassive('EXECUTE_THRESHOLD_UP'),
    cardsPlayedThisTurn: s.cardsPlayedThisTurn
  };
}

function conditionHolds(card: Card, proxy: EnemyProxy, ctx: PlanContext): boolean {
  const cb = card.conditionalBonus;
  if (!cb) return false;
  switch (cb.condition) {
    case 'TARGET_SHIELDED':
      return proxy.shield > 0;
    case 'TARGET_BURNING':
      return proxy.burn > 0;
    case 'TARGET_CORRODED':
      return proxy.corrosion > 0;
    case 'TARGET_SHOCKED':
      return proxy.shock > 0;
    case 'TARGET_PRESSURED':
      return proxy.pressure > 0;
    case 'FIRST_CARD':
      return ctx.cardsPlayedThisTurn === 0;
    case 'TARGET_LOW_HP':
      return proxy.hp < proxy.maxHp * (cb.threshold ?? 0.5);
    case 'SELF_LOW_HP':
      return ctx.playerHp < ctx.playerMaxHp * (cb.threshold ?? 0.5);
    default:
      return false;
  }
}

/**
 * Mirrors CombatEngine.resolveCardDamage / applyDamageToEnemy well enough to
 * plan a turn: applies every hit to `proxy` and returns the HP damage dealt.
 * `ctx.overclock` is consumed by the first attacking action of the turn.
 */
function applyCardToProxy(card: Card, proxy: EnemyProxy, ctx: PlanContext): number {
  const hits = Math.max(1, card.hits ?? 1);
  const pierce = card.keywords?.includes('PIERCE') ?? false;
  const hasExecute = card.keywords?.includes('EXECUTE') ?? false;
  const executeThreshold = ctx.executeUp
    ? Math.max(card.executeThreshold ?? 0.3, 0.5)
    : card.executeThreshold ?? 0.3;
  const comboDamage =
    (card.keywords?.includes('COMBO') ?? false) && ctx.cardsPlayedThisTurn > 0
      ? card.comboBonus?.damage ?? 0
      : 0;
  const conditional = conditionHolds(card, proxy, ctx);

  let overclockLeft = ctx.overclock;
  let overclockSpent = false;
  let shockConsumed = false;
  let hpDamage = 0;

  for (let h = 0; h < hits; h++) {
    if (proxy.hp <= 0) break;

    let dmg = card.damage ?? 0;
    if (conditional && card.conditionalBonus) {
      if (card.conditionalBonus.bonusDamage) dmg += card.conditionalBonus.bonusDamage;
      if (card.conditionalBonus.multiplier) dmg *= card.conditionalBonus.multiplier;
    }
    if (!overclockSpent && overclockLeft > 0) {
      dmg += overclockLeft;
      overclockSpent = true;
    }
    if (ctx.vulnerableTalent > 0 && proxy.vulnerable > 0) dmg += ctx.vulnerableTalent;
    if (comboDamage > 0) dmg += comboDamage;

    if (proxy.vulnerable > 0) dmg *= 1.25;
    if (proxy.shock > 0) {
      dmg *= ctx.boostEmp ? 1.75 : 1.5;
      if (!shockConsumed) {
        shockConsumed = true;
        proxy.shock = Math.max(0, proxy.shock - 1);
      }
    }
    if (ctx.weak) dmg *= 0.75;
    if (hasExecute && proxy.hp < proxy.maxHp * executeThreshold) dmg *= 2;

    hpDamage += applyHitToProxy(proxy, Math.max(0, Math.round(dmg)), pierce);
  }

  if (overclockSpent) ctx.overclock = 0;

  // Statuses this card applies benefit later cards in the same plan.
  if (proxy.hp > 0) {
    for (const st of card.statusesApplied ?? []) {
      if (st.type === 'VULNERABLE') proxy.vulnerable += st.value;
      else if (st.type === 'SHOCK') proxy.shock += st.value;
      else if (st.type === 'BURN') proxy.burn += st.value;
      else if (st.type === 'CORROSION') proxy.corrosion += st.value;
      else if (st.type === 'PRESSURE') proxy.pressure += st.value;
    }
    if (card.customEffectId === 'IMPLODE') {
      const burst = Math.min(proxy.hp, proxy.pressure * FORCED_IMPLOSION_PER_STACK);
      proxy.hp -= burst; hpDamage += burst; proxy.pressure = 0;
    }
    hpDamage += implodeProxy(proxy);
  }

  return hpDamage;
}

/** Pressure that reached its limit goes off at once, and can be the killing blow. */
function implodeProxy(proxy: EnemyProxy): number {
  let hpDamage = 0;
  for (; proxy.pressure >= PRESSURE_LIMIT && proxy.hp > 0; proxy.pressure -= PRESSURE_LIMIT) {
    const burst = Math.min(proxy.hp, IMPLOSION_DAMAGE);
    proxy.hp -= burst; hpDamage += burst;
  }
  return hpDamage;
}

function applyHitToProxy(proxy: EnemyProxy, amount: number, pierce: boolean): number {
  if (proxy.cloak > 0) {
    proxy.cloak -= 1;
    return 0;
  }
  let remaining = amount;
  if (!pierce && proxy.shield > 0) {
    const absorbed = Math.min(proxy.shield, remaining);
    proxy.shield -= absorbed;
    remaining -= absorbed;
  }
  const hpDamage = Math.min(proxy.hp, Math.max(0, remaining));
  proxy.hp -= hpDamage;
  return hpDamage;
}

/**
 * Damage a DoT stack will still deal before it decays away (half per tick),
 * capped at four ticks because most fights do not last longer than that.
 */
function dotProjection(stacks: number): number {
  let total = 0;
  for (let i = 0, v = stacks; i < 4 && v > 0; i++, v -= stackDecay(v)) total += v;
  return total;
}

const BURN_DOT_WEIGHT = 0.55; // pierce, reliable
const CORROSION_DOT_WEIGHT = 0.45; // eaten by shield first
/** A unit does nothing on the turn it is played, so its projected value is discounted. */
const DEPLOY_TEMPO_DISCOUNT = 0.7;
const SETUP_STATUS_WEIGHT: Partial<Record<StatusEffectType, number>> = {
  VULNERABLE: 2.0,
  SHOCK: 2.5,
  WEAK: 1.5,
  STUN: 8.0,
  PRESSURE: 1.2
};

/** Extra value of the statuses a card applies, beyond its immediate damage. */
function statusValueOf(card: Card, area: number): number {
  let value = 0;
  for (const st of card.statusesApplied ?? []) {
    if (st.type === 'BURN') value += dotProjection(st.value) * BURN_DOT_WEIGHT;
    else if (st.type === 'CORROSION') value += dotProjection(st.value) * CORROSION_DOT_WEIGHT;
    else value += (SETUP_STATUS_WEIGHT[st.type] ?? 0) * st.value;
  }
  return value * area;
}

function applyWeaponToProxy(engine: CombatEngine, proxy: EnemyProxy, ctx: PlanContext): number {
  const weapon = engine.getState().weapon;
  if (!weapon.damage) {
    if (weapon.statusType !== 'PRESSURE') return 0;
    proxy.pressure += weapon.statusValue ?? 0;
    return implodeProxy(proxy);
  }
  let dmg = weapon.damage;
  if (ctx.overclock > 0) {
    dmg += ctx.overclock;
    ctx.overclock = 0;
  }
  if (proxy.vulnerable > 0) dmg *= 1.25;
  if (proxy.shock > 0) {
    dmg *= ctx.boostEmp ? 1.75 : 1.5;
    proxy.shock = Math.max(0, proxy.shock - 1);
  }
  if (ctx.weak) dmg *= 0.75;
  let hp = applyHitToProxy(proxy, Math.max(0, Math.round(dmg)), weapon.pierce ?? false);
  if (proxy.hp > 0 && weapon.statusType && weapon.statusValue) {
    if (weapon.statusType === 'SHOCK') proxy.shock += weapon.statusValue;
    else if (weapon.statusType === 'BURN') proxy.burn += weapon.statusValue;
    else if (weapon.statusType === 'CORROSION') proxy.corrosion += weapon.statusValue;
    else if (weapon.statusType === 'VULNERABLE') proxy.vulnerable += weapon.statusValue;
    else if (weapon.statusType === 'PRESSURE') { proxy.pressure += weapon.statusValue; hp += implodeProxy(proxy); }
  }
  return hp;
}

/** One thing the bot can do this turn. */
type BotAction =
  | { kind: 'CARD'; cardId: string; targetId?: string }
  | { kind: 'WEAPON'; targetId?: string };

function isSacrifice(card: Card): boolean {
  return (card.heal ?? 0) < 0;
}

function isDamaging(card: Card): boolean {
  return (card.damage ?? 0) > 0;
}

function hasEnemyStatus(card: Card, types: StatusEffectType[]): boolean {
  return (card.statusesApplied ?? []).some(s => types.includes(s.type));
}

/** Enemies sorted the way SIM-SPEC section "Bot" step 2 describes. */
function targetPriority(engine: CombatEngine, previews: Map<string, IntentPreview>, pierceReady: boolean): Enemy[] {
  const enemies = [...engine.getState().enemies];
  return enemies.sort((a, b) => {
    const supportA = isSupportIntent(a) ? 0 : 1;
    const supportB = isSupportIntent(b) ? 0 : 1;
    if (supportA !== supportB) return supportA - supportB;

    // Burn already on an enemy is guaranteed pierce damage, so it lowers the
    // effective HP the bot still has to remove itself.
    const effA = a.hp + (pierceReady ? 0 : a.shield) - (a.statuses.BURN ?? 0);
    const effB = b.hp + (pierceReady ? 0 : b.shield) - (b.statuses.BURN ?? 0);
    if (effA !== effB) return effA - effB;

    const totalA = previews.get(a.instanceId)?.total ?? 0;
    const totalB = previews.get(b.instanceId)?.total ?? 0;
    return totalB - totalA;
  });
}

function isSupportIntent(enemy: Enemy): boolean {
  const intent = enemy.currentIntent;
  return intent.type === 'HEAL' || intent.type === 'SUMMON' || intent.buffAllies === true;
}

interface TurnPlan {
  previews: Map<string, IntentPreview>;
  order: Enemy[];
  threat: number;
  pierceReady: boolean;
}

function surveyTurn(engine: CombatEngine): TurnPlan {
  const s = engine.getState();
  const previews = new Map<string, IntentPreview>();
  let threat = 0;
  for (const enemy of s.enemies) {
    const preview = engine.getIntentPreview(enemy);
    previews.set(enemy.instanceId, preview);
    threat += preview.hpLoss;
  }

  const pierceReady =
    s.hand.some(c => (c.keywords?.includes('PIERCE') ?? false) && engine.canPlayCard(c)) ||
    ((s.weapon.pierce ?? false) && engine.canUseWeapon());

  return { previews, order: targetPriority(engine, previews, pierceReady), threat, pierceReady };
}

/**
 * Greedy lethal search: for each enemy in priority order, try to kill it with the
 * energy available. Single-card kills are preferred (cheapest first) and the
 * greedy fallback stops the moment the target is dead, so the package is minimal.
 */
function findLethalPackage(engine: CombatEngine, plan: TurnPlan): BotAction[] | null {
  const s = engine.getState();
  const lowHp = s.playerHp < s.playerMaxHp * 0.35;

  const attackCards = s.hand.filter(
    c => (isDamaging(c) || hasEnemyStatus(c, ['PRESSURE'])) && engine.canPlayCard(c) && !(lowHp && isSacrifice(c)) && survivesSacrifice(c, s.playerHp)
  );

  for (const enemy of plan.order) {
    const baseCtx = makePlanContext(engine);
    const proxy = proxyOf(enemy);
    if (proxy.hp <= 0) continue;

    // (a) cheapest single card / weapon that kills outright.
    let best: { actions: BotAction[]; cost: number } | null = null;
    for (const card of attackCards) {
      const p = { ...proxy };
      const ctx = { ...baseCtx };
      applyCardToProxy(card, p, ctx);
      if (p.hp <= 0) {
        const cost = engine.getCardEffectiveCost(card);
        if (!best || cost < best.cost) {
          best = { actions: [{ kind: 'CARD', cardId: card.id, targetId: enemy.instanceId }], cost };
        }
      }
    }
    if (engine.canUseWeapon()) {
      const p = { ...proxy };
      const ctx = { ...baseCtx };
      applyWeaponToProxy(engine, p, ctx);
      if (p.hp <= 0) {
        const cost = s.weapon.energyCost;
        if (!best || cost < best.cost) {
          best = { actions: [{ kind: 'WEAPON', targetId: enemy.instanceId }], cost };
        }
      }
    }
    if (best) return best.actions;

    // (b) greedy combination, most damage per energy first.
    interface RankedOption {
      card: Card | null;
      cost: number;
      dpe: number;
    }
    const ranked: RankedOption[] = attackCards.map(card => {
      const cost = engine.getCardEffectiveCost(card);
      const probe = { ...proxy };
      const probeCtx = { ...baseCtx };
      const dmg = applyCardToProxy(card, probe, probeCtx);
      return { card, cost, dpe: dmg / Math.max(0.5, cost) };
    });
    if (engine.canUseWeapon() && ((s.weapon.damage ?? 0) > 0 || s.weapon.statusType === 'PRESSURE')) {
      const probe = { ...proxy };
      const probeCtx = { ...baseCtx };
      const dmg = applyWeaponToProxy(engine, probe, probeCtx);
      ranked.push({ card: null, cost: s.weapon.energyCost, dpe: dmg / Math.max(0.5, s.weapon.energyCost) });
    }
    ranked.sort((a, b) => b.dpe - a.dpe);

    const ctx = { ...baseCtx };
    const p = { ...proxy };
    let energy = s.energy;
    const actions: BotAction[] = [];
    const used = new Set<string>();

    for (const entry of ranked) {
      if (p.hp <= 0) break;
      if (energy < entry.cost) continue;
      if (entry.card === null) {
        energy -= entry.cost;
        applyWeaponToProxy(engine, p, ctx);
        actions.push({ kind: 'WEAPON', targetId: enemy.instanceId });
        continue;
      }
      if (used.has(entry.card.id)) continue;
      energy -= entry.cost;
      used.add(entry.card.id);
      applyCardToProxy(entry.card, p, ctx);
      ctx.cardsPlayedThisTurn += 1;
      actions.push({ kind: 'CARD', cardId: entry.card.id, targetId: enemy.instanceId });
    }

    if (p.hp <= 0 && actions.length > 0) return actions;
  }

  return null;
}

function survivesSacrifice(card: Card, hp: number): boolean {
  const heal = card.heal ?? 0;
  return heal >= 0 || Math.abs(heal) < hp;
}

/** Effective shield a card would grant (talent bonus + active combo). */
function shieldValueOf(engine: CombatEngine, card: Card): number {
  const s = engine.getState();
  let value = card.shield ?? 0;
  if (value <= 0) return 0;
  if ((card.keywords?.includes('COMBO') ?? false) && s.cardsPlayedThisTurn > 0) {
    value += card.comboBonus?.shield ?? 0;
  }
  return value + engine.passiveValue('SHIELD_CARD_BONUS');
}

/** One non-lethal decision. Returns null when the turn should end. */
function decideSingleAction(engine: CombatEngine, plan: TurnPlan, shieldEnergySpent: { value: number }): BotAction | null {
  const s = engine.getState();
  const lowHp = s.playerHp < s.playerMaxHp * 0.35;
  const subclass = s.characterClass.subclass;
  // The Clockmaker loses nothing by swapping out a unit on its last turn: the new one acts now.
  const hasRoomToDeploy = s.deployables.length < MAX_DEPLOYED || (subclass === 'CLOCKMAKER' && s.deployables[0].turnsLeft <= 1);
  const target = plan.order[0];
  const targetId = target ? target.instanceId : undefined;

  const playable = s.hand.filter(c => engine.canPlayCard(c));
  const allowed = playable.filter(c => !(lowHp && isSacrifice(c)) && survivesSacrifice(c, s.playerHp));

  // 0. Purge malware from hand when the data ever makes it playable.
  const malware = allowed.find(c => c.type === 'MALWARE');
  if (malware) return { kind: 'CARD', cardId: malware.id, targetId };

  // 1. Net-neutral-or-better energy / draw engines run first: they only widen
  //    what the rest of the turn can do.
  const engines = allowed.filter(c => {
    const gain = c.energyGain ?? 0;
    if (gain <= 0) return false;
    return gain >= engine.getCardEffectiveCost(c);
  });
  if (engines.length > 0) {
    engines.sort(
      (a, b) => (b.energyGain ?? 0) + (b.drawCards ?? 0) - ((a.energyGain ?? 0) + (a.drawCards ?? 0))
    );
    return { kind: 'CARD', cardId: engines[0].id, targetId };
  }

  // 2. Shielding. `threat` is recomputed from the previews every iteration, so it
  //    already reflects the shield gained so far. Incoming lethal damage buys any
  //    amount of shield; otherwise the bot tolerates a small hit and keeps energy
  //    for offence (half the turn's energy at most).
  const lethalIncoming = plan.threat >= s.playerHp;
  const tolerance = lethalIncoming ? 0 : Math.max(3, Math.round(s.playerMaxHp * 0.12));
  const shieldBudget = lethalIncoming ? Number.POSITIVE_INFINITY : Math.ceil(s.maxEnergy / 2);

  if (plan.threat > tolerance && shieldEnergySpent.value < shieldBudget) {
    const shieldCards = allowed
      .filter(c => shieldValueOf(engine, c) > 0)
      .map(c => ({ card: c, cost: engine.getCardEffectiveCost(c), value: shieldValueOf(engine, c) }))
      .sort((a, b) => b.value / Math.max(0.5, b.cost) - a.value / Math.max(0.5, a.cost) || a.cost - b.cost);
    if (shieldCards.length > 0) {
      shieldEnergySpent.value += shieldCards[0].cost;
      return { kind: 'CARD', cardId: shieldCards[0].card.id, targetId };
    }
  }

  // 3. Debuffs: WEAK on something that attacks this turn, VULNERABLE/SHOCK on the
  //    target we are about to hit. Only while we can still afford an attack after.
  const pureDebuffs = allowed.filter(c => !isDamaging(c) && (c.statusesApplied ?? []).length > 0);
  if (pureDebuffs.length > 0) {
    const attackersExist = s.enemies.some(e => (plan.previews.get(e.instanceId)?.total ?? 0) > 0);
    const attackCardsInHand = allowed.filter(isDamaging);
    for (const card of pureDebuffs.sort(
      (a, b) => cardUtility(b) / (b.energyCost + 1) - cardUtility(a) / (a.energyCost + 1)
    )) {
      const cost = engine.getCardEffectiveCost(card);
      const leavesEnergy = s.energy - cost >= 1 || attackCardsInHand.length === 0;
      if (!leavesEnergy) continue;
      const weakUseful = hasEnemyStatus(card, ['WEAK']) && attackersExist;
      const offensiveUseful =
        hasEnemyStatus(card, ['VULNERABLE', 'SHOCK']) && (attackCardsInHand.length > 0 || engine.canUseWeapon());
      const dotUseful = hasEnemyStatus(card, ['BURN', 'CORROSION', 'STUN', 'PRESSURE']);
      if (weakUseful || offensiveUseful || dotUseful) {
        const debuffTarget =
          weakUseful && !offensiveUseful ? biggestAttacker(engine, plan) ?? targetId : targetId;
        return { kind: 'CARD', cardId: card.id, targetId: debuffTarget };
      }
    }
  }

  // 4. Attacks, ranked by value per energy against the priority target: immediate
  //    damage plus the damage-over-time and setup statuses the card leaves behind
  //    (without this a corrosion/burn deck reads as half its real output). Area
  //    cards are preferred while two or more enemies are alive. The weapon competes
  //    in the same ranking so a ready weapon is never wasted behind a full hand.
  //    v4: a DEPLOYABLE card joins the same ranking while the field has room
  //    (capacity 2) — its unit's damage/shield/heal per turn is scored like any
  //    other output, discounted because it cannot act until the next turn.
  if (target) {
    const ctx = makePlanContext(engine);
    const multiEnemy = s.enemies.length >= 2;
    const scored = allowed
      .filter(c => isDamaging(c) || (hasRoomToDeploy && !!c.deployable))
      .map(card => {
        const probe = proxyOf(target);
        const probeCtx = { ...ctx };
        const dmg = applyCardToProxy(card, probe, probeCtx);
        const cost = engine.getCardEffectiveCost(card) - (card.deployable && subclass === 'CLOCKMAKER' ? WINDING_ENERGY : 0);
        const area = card.target === 'ALL_ENEMIES' && multiEnemy ? 1.7 : 1;
        const deployed = hasRoomToDeploy ? deployableValue(card, subclass) * (subclass === 'CLOCKMAKER' ? 0.8 : DEPLOY_TEMPO_DISCOUNT) : 0;
        const value =
          (dmg * area + statusValueOf(card, area) + shieldValueOf(engine, card) * 0.5) * (card.keywords?.includes('ECHO') ? 1.6 : 1) + deployed;
        return { card, cost, score: value / Math.max(0.5, cost) };
      })
      .sort((a, b) => b.score - a.score);

    let weaponScore = -1;
    if (engine.canUseWeapon()) {
      const probe = proxyOf(target);
      const probeCtx = { ...ctx };
      const dmg = applyWeaponToProxy(engine, probe, probeCtx);
      const w = s.weapon;
      let value = dmg + (w.shield ?? 0) * 0.6 + (w.heal ?? 0) * 0.6;
      if (w.statusType === 'BURN') value += dotProjection(w.statusValue ?? 0) * BURN_DOT_WEIGHT;
      else if (w.statusType === 'CORROSION') value += dotProjection(w.statusValue ?? 0) * CORROSION_DOT_WEIGHT;
      else if (w.statusType) value += (SETUP_STATUS_WEIGHT[w.statusType] ?? 0) * (w.statusValue ?? 0);
      weaponScore = value / Math.max(0.5, w.energyCost);
    }

    if (scored.length > 0 && scored[0].score >= weaponScore) {
      return { kind: 'CARD', cardId: scored[0].card.id, targetId };
    }
    if (weaponScore >= 0) return { kind: 'WEAPON', targetId };
    if (scored.length > 0) return { kind: 'CARD', cardId: scored[0].card.id, targetId };
  }

  // 5. Weapon even when nothing above wanted it (shield / status weapons).
  if (engine.canUseWeapon()) return { kind: 'WEAPON', targetId };

  // 6. Anything still playable that is not a waste.
  const leftovers = allowed
    .filter(c => {
      if ((c.heal ?? 0) > 0 && s.playerHp > s.playerMaxHp * 0.85) return false; // no healing at full HP
      // A third unit retires the oldest one: never deploy into a full field.
      if (c.deployable && !hasRoomToDeploy) return false;
      return true;
    })
    .sort((a, b) => cardUtility(b) - cardUtility(a));
  if (leftovers.length > 0) return { kind: 'CARD', cardId: leftovers[0].id, targetId };

  return null;
}

function biggestAttacker(engine: CombatEngine, plan: TurnPlan): string | undefined {
  let best: { id: string; total: number } | null = null;
  for (const enemy of engine.getState().enemies) {
    const total = plan.previews.get(enemy.instanceId)?.total ?? 0;
    if (total > 0 && (!best || total > best.total)) best = { id: enemy.instanceId, total };
  }
  return best?.id;
}

/** Energy worth keeping so the depth of this turn does not crush you. 0 when it would not help. */
function pumpReserve(engine: CombatEngine): number {
  const s = engine.getState();
  const over = (s.playerStatuses.PRESSURE ?? 0) + (s.rules?.depth ?? 0) - (PRESSURE_LIMIT - 1);
  if (!s.rules?.depth || over <= 0) return 0;
  const needed = Math.ceil(over / VENT_PER_ENERGY);
  return needed <= 2 ? needed : 0;
}

const MAX_ACTIONS_PER_TURN = 60;

function botTurn(engine: CombatEngine, buildAware = false): void {
  const shieldEnergySpent = { value: 0 };
  let guard = 0;

  while (guard++ < MAX_ACTIONS_PER_TURN) {
    const s = engine.getState();
    if (s.isCombatOver || !s.isPlayerTurn) return;

    const plan = surveyTurn(engine);
    if (plan.order.length === 0) return;

    const lethal = findLethalPackage(engine, plan);
    if (lethal && lethal.length > 0) {
      let progressed = false;
      for (const action of lethal) {
        if (engine.getState().isCombatOver) break;
        if (executeAction(engine, action)) progressed = true;
      }
      if (progressed) continue;
    }

    const action = (buildAware ? buildAction(engine) : null) ?? decideSingleAction(engine, plan, shieldEnergySpent);
    if (!action) return;
    // Running the pumps with one or two points of energy beats an implosion on yourself.
    const reserve = pumpReserve(engine);
    if (reserve > 0) {
      const card = action.kind === 'CARD' ? s.hand.find(c => c.id === action.cardId) : undefined;
      const cost = action.kind === 'WEAPON' ? s.weapon.energyCost : card ? engine.getCardEffectiveCost(card) - (card.energyGain ?? 0) : 0;
      if (cost > 0 && s.energy - cost < reserve && !card?.vent && card?.customEffectId !== 'TRANSFER_PRESSURE') return;
    }
    if (!executeAction(engine, action)) return;
  }
}

/** Returns true when the action actually changed the state. */
function executeAction(engine: CombatEngine, action: BotAction): boolean {
  const before = engine.getState();
  if (action.kind === 'WEAPON') {
    if (!engine.canUseWeapon()) return false;
    engine.useWeapon(action.targetId);
    return true;
  }
  const card = before.hand.find(c => c.id === action.cardId);
  if (!card || !engine.canPlayCard(card)) return false;
  const playedBefore = before.cardsPlayedThisTurn;
  engine.playCard(action.cardId, action.targetId);
  const after = engine.getState();
  // Guards against a pathological "played but nothing happened" loop. Hand size is no proof:
  // a card that draws one leaves it unchanged, and the bot used to end its turn there.
  return after.cardsPlayedThisTurn !== playedBefore || after.isCombatOver || !after.isPlayerTurn;
}

// ============================================================================
// 5. Run controller
// ============================================================================

interface FightRecord {
  sector: number;
  floor: number;
  tier: EncounterTier;
  encounterId: string;
  turns: number;
  hpBefore: number;
  hpAfter: number;
  maxHp: number;
  /** v4: alert level the encounter was instantiated with. */
  alert: number;
  result: 'VICTORY' | 'DEFEAT' | 'CENSORED';
}

interface RunResult {
  deckPlan?: string;
  /** Share of the final non-malware deck that is the plan itself. */
  planShare?: number;
  deckIds?: string[];
  pactDecisions: { sector: number; offers: string[]; chosen: string | null; ready: boolean; reason: string }[];
  resonanceStats: Record<string, ResonanceStats>;
  cardsRemoved: number;
  creditsSpent: number;
  unplayedCards: number;
  classId: string;
  subclass?: string;
  story: StoryId;
  corruption: number;
  policy: PolicyName;
  runIndex: number;
  seed: number;
  outcome: 'WIN' | 'DEATH' | 'CENSORED';
  sector: number;
  floor: number;
  depth: number; // 1..18
  level: number;
  xp: number;
  credits: number;
  deckSize: number;
  hp: number;
  maxHp: number;
  implants: string[];
  talents: string[];
  killerEncounterId: string | null;
  killerTier: EncounterTier | null;
  hpTrajectory: number[];
  fights: FightRecord[];
  totalTurns: number;
  // --- v4 ---
  /** Highest alert level the run ever reached (SPEC-v4 §4, `stats.highestAlert`). */
  highestAlert: number;
  /** Story flags at the end of the run (SPEC-v4 §3). */
  flags: StoryFlags;
  /** Forge activity, for the balance report. */
  enchantsBought: number;
  transformsBought: number;
  weaponsBought: number;
  /** Enemies that were not summoned, as the shard count reads them. */
  enemiesDefeated: number;
}

interface RunState {
  cls: CharacterClass;
  classId: string;
  deck: Card[];
  hp: number;
  maxHp: number;
  credits: number;
  xp: number;
  level: number;
  implants: CyberwareImplant[];
  talents: Talent[];
  corruption: number;
  seed: number;
  sectorId: number;
  floor: number;
  utilityCtx: CardUtilityContext;
  draft: 'score' | 'trial';
  // --- v4 ---
  flags: StoryFlags;
  alert: number;
  /** How many COMBAT/ELITE/EVENT nodes of the current floor are already cleared. */
  alertNodesThisFloor: number;
  lab: LabBonuses;
  lastBreathUsed: boolean;
  rerollsUsed: number;
  expansions: ExpansionId[];
  sectors: number[];
  /** Monotonic counter behind the run-local card ids (see `adoptCard`). */
  cardSerial: number;
}

function priceOf(base: number, corruption: number): number {
  return corruption >= CORRUPTION_PRICE_LEVEL ? Math.round(base * CORRUPTION_PRICE_MULTIPLIER) : base;
}

function nodeRng(state: RunState, nodeId: string, label: string): Rng {
  return createRng(hashSeed(state.seed, state.sectorId, state.floor, nodeId)).fork(label);
}

/**
 * v4 — run-local card instance ids.
 *
 * `createCardInstance` numbers cards from a process-global counter, so the same
 * card holds a different id depending on how many runs came before it. That was
 * harmless while ids were pure bookkeeping (the fingerprint ignores them), but
 * the forge derives its rng from the card id exactly like GameContext does
 * (`nodeRng(nodeId, 'enchant:' + cardId)`), which would make the enchantment
 * offers depend on the run order. Every card that enters a deck therefore gets
 * a deterministic per-run id here; in the real game the persisted save plays
 * the same role. Upgrades and enchantments keep the id, as they do in `cards.ts`.
 */
function adoptCard(state: RunState, card: Card): Card {
  state.cardSerial += 1;
  return { ...card, id: `${card.baseId}#R${state.cardSerial}` };
}

/** `createCardInstance` + a run-local id, for every card that joins the deck. */
function newDeckCard(state: RunState, baseId: string, level: number = 0): Card {
  return adoptCard(state, createCardInstance(baseId, level));
}

interface SimConfig {
  pacts?: boolean;
  pactMode?: 'legacy' | 'adaptive';
  buildAware?: boolean;
  classId: string;
  corruption: number;
  policy: PolicyName;
  runIndex: number;
  baseSeed: number;
  maxRounds: number;
  deck?: string | null;
  bot?: BotName;
  /** Laboratory levels, or the share of it already paid for. */
  lab?: LabLevels | number;
  story?: StoryId;
  subclass?: string | null;
  draft?: 'score' | 'trial';
}

export function simulateRun(cfg: SimConfig): RunResult {
  const story = storyById(cfg.story ?? 'CORE');
  const lab = labBonuses(typeof cfg.lab === 'number' ? labAtShare(cfg.lab) : cfg.lab ?? {});
  const cls = equipClass(resolveClass(cfg.classId, cfg.subclass), lab);
  const seed = hashSeed(cfg.baseSeed, cfg.classId, cfg.corruption, cfg.policy, cfg.runIndex) >>> 0;
  const archetype = cfg.deck ? ARCHETYPES.find(a => a.id === cfg.deck) : undefined;
  const expansions = runExpansions(story.sectors[0], subclassById(cls.subclass)?.expansion);

  let serial = 0;
  const deck = startingDeck(cls, lab, cfg.corruption).map(card => ({ ...card, id: `${card.baseId}#R${++serial}` }));

  const state: RunState = {
    cls,
    classId: cls.id,
    deck,
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    credits: START_CREDITS + lab.STARTING_CREDITS,
    lab,
    lastBreathUsed: false,
    rerollsUsed: 0,
    expansions,
    sectors: story.sectors,
    xp: 0,
    level: 1,
    implants: startingImplants(lab),
    talents: [],
    corruption: cfg.corruption,
    seed,
    sectorId: story.sectors[0],
    floor: 1,
    utilityCtx: { primaryEnergy: cls.primaryEnergy, archetype, subclass: cls.subclass },
    draft: cfg.draft ?? 'score',
    flags: {},
    alert: 0,
    alertNodesThisFloor: 0,
    cardSerial: serial
  };

  if (cfg.buildAware) state.utilityCtx.loadout = () => ({ deck: state.deck, weapon: state.cls.weapon, implants: state.implants, talents: state.talents });
  const result: RunResult = {
    pactDecisions: [], resonanceStats: {}, cardsRemoved: 0, creditsSpent: 0, unplayedCards: 0,
    classId: cls.id,
    subclass: cls.subclass,
    story: story.id,
    corruption: cfg.corruption,
    policy: cfg.policy,
    runIndex: cfg.runIndex,
    seed,
    outcome: 'DEATH',
    sector: 1,
    floor: 1,
    depth: 1,
    level: 1,
    xp: 0,
    credits: START_CREDITS,
    deckSize: deck.length,
    hp: state.hp,
    maxHp: state.maxHp,
    implants: [],
    talents: [],
    killerEncounterId: null,
    killerTier: null,
    hpTrajectory: [state.hp],
    fights: [],
    totalTurns: 0,
    highestAlert: 0,
    flags: {},
    enchantsBought: 0,
    transformsBought: 0,
    weaponsBought: 0,
    enemiesDefeated: 0
  };

  // What the laboratory hands over before setting out: implant, card, talents.
  const opening = openingOffers(seed, cls, lab, expansions);
  if (opening.implants.length) acquireImplant(state, bestImplant(state, opening.implants));
  if (opening.cards.length) takeCard(state, opening.cards, 'hangar');
  state.xp = openingXp(lab);
  gainLevels(state, 'hangar');

  outer: for (const [index, sectorId] of story.sectors.entries()) {
    state.sectorId = sectorId;
    // GameContext.advanceFloor heals a fraction of max HP when a run enters the
    // next sector, so floor 1 is not fought on boss-fight leftovers. Mirrored
    // here; a new sector also means a fresh security grid (alert back to 0).
    if (index > 0) {
      state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * SECTOR_TRANSITION_HEAL_FRACTION));
      state.alert = 0;
    }
    for (let floor = 1; floor <= FLOORS_PER_SECTOR; floor++) {
      state.floor = floor;
      if (cfg.pacts && floor === 3) {
        const loadout = { deck: state.deck, weapon: state.cls.weapon, implants: state.implants, talents: state.talents };
        const offers = pactOffers(state.seed, sectorId, state.implants.map(i => i.id), cfg.pactMode === 'legacy' ? undefined : loadout);
        const score = (r: typeof offers[number]) => state.deck.filter(c => r.buildTags.some(t => cardTags(c).includes(t))).length;
        const ranked = [...offers].sort((a, b) => score(b) - score(a));
        const compatible = ranked.filter(r => analyzeResonance(r, loadout).ready);
        const chosen = cfg.buildAware ? (state.hp / state.maxHp >= .4 ? compatible[0] : undefined) : ranked[0];
        result.pactDecisions.push({ sector: sectorId, offers: offers.map(r => r.id), chosen: chosen?.id ?? null,
          ready: offers.some(r => analyzeResonance(r, loadout).ready),
          reason: chosen ? 'accepted' : state.hp / state.maxHp < .4 ? 'low_hp' : 'missing_prerequisite' });
        if (chosen) { state.implants.push(chosen); state.flags.voidExposure = getExposure(state.flags) + 1; }
        state.flags[`pactSector${sectorId}`] = true;
      }
      state.alertNodesThisFloor = 0;
      result.sector = sectorId;
      result.floor = floor;
      result.depth = index * FLOORS_PER_SECTOR + floor;

      const choices = generateFloorChoices(
        sectorId,
        floor,
        createRng(hashSeed(state.seed, sectorId, floor)),
        state.corruption,
        state.flags
      );
      const plan = planFloor(choices, floor, cfg.policy, state);

      for (const node of plan) {
        const alive = visitNode(state, node, result, cfg);
        result.hpTrajectory.push(state.hp);
        // SPEC-v4 §4: completing a COMBAT/ELITE/EVENT node while another one of
        // this floor is already completed raises the alert (cap 5). The node
        // just cleared was therefore fought at the PREVIOUS alert level, exactly
        // like `completeActiveNodeAndReturnOrAdvance` in GameContext.
        if (alive && ALERT_NODE_TYPES.includes(node.type)) {
          if (state.alertNodesThisFloor > 0) {
            state.alert = Math.min(MAX_ALERT, state.alert + 1);
            result.highestAlert = Math.max(result.highestAlert, state.alert);
          }
          state.alertNodesThisFloor += 1;
        }
        if (!alive) break outer;
        if (node.type === 'BOSS' && index === story.sectors.length - 1) {
          result.outcome = 'WIN';
          break outer;
        }
      }
    }
  }

  result.level = state.level;
  result.xp = state.xp;
  result.credits = state.credits;
  result.deckSize = state.deck.length;
  result.hp = state.hp;
  result.maxHp = state.maxHp;
  result.implants = state.implants.map(i => i.id).sort();
  result.talents = state.talents.map(t => t.id).sort();
  result.flags = { ...state.flags };
  if (archetype) {
    const own = state.deck.filter(c => c.type !== 'MALWARE');
    result.deckPlan = archetype.id;
    result.planShare = own.filter(c => archetype.fit(c) === 2).length / Math.max(1, own.length);
    result.deckIds = state.deck.map(c => c.baseId);
  }
  return result;
}

/**
 * Which nodes of this floor the run will actually visit.
 * `sweep` clears everything (exclusive groups aside) and puts preparation nodes
 * before an ELITE so the ripperdoc / merchant is used first; `prudent` follows
 * SIM-SPEC's single-node route.
 */
function planFloor(choices: SectorNode[], floor: number, policy: PolicyName, state: RunState): SectorNode[] {
  const combats = choices.filter(n => n.type === 'COMBAT');
  const elite = choices.find(n => n.type === 'ELITE');
  const boss = choices.find(n => n.type === 'BOSS');
  const event = choices.find(n => n.type === 'EVENT');
  const merchant = choices.find(n => n.type === 'MERCHANT');
  const rest = choices.find(n => n.type === 'REST');
  const hurt = state.hp < state.maxHp * 0.7;

  if (boss) return [boss];

  if (floor === 5) {
    // Exclusive group "F5": taking one locks the other.
    const pick = hurt ? rest ?? merchant : merchant ?? rest;
    return pick ? [pick] : [];
  }

  if (policy === 'adaptive') {
    const health = state.hp / state.maxHp;
    if (elite) return [event, merchant, rest, ...(health >= 0.6 ? [elite] : [])].filter((n): n is SectorNode => !!n);
    // One fight always, the optional ones only in good shape; preparation in between.
    const fights = floor === 1 ? combats.slice(0, health >= 0.75 ? 2 : 1) : health >= 0.55 ? combats : [];
    return [...fights, event, merchant, rest].filter((n): n is SectorNode => !!n);
  }

  if (policy === 'sweep') {
    if (elite) {
      // Prepare first, then the elite.
      return [event, merchant, rest, elite].filter((n): n is SectorNode => !!n);
    }
    // Cheap fights first (rewards before spending), then event, shop, rest.
    return [...combats, event, merchant, rest].filter((n): n is SectorNode => !!n);
  }

  // prudent
  if (floor === 1) {
    const cheapest = [...combats].sort((a, b) => (a.enemyCount ?? 9) - (b.enemyCount ?? 9))[0];
    return cheapest ? [cheapest] : [];
  }
  if (floor === 2) {
    if (event) return [event];
    if (merchant) return [merchant];
    return combats.length > 0 ? [combats[0]] : [];
  }
  if (floor === 3) {
    if (event) return [event];
    return combats.length > 0 ? [combats[0]] : [];
  }
  if (floor === 4) {
    const ready = state.hp >= state.maxHp * 0.6 && state.level >= 3;
    if (elite && ready) return [elite];
    if (event) return [event];
    return elite ? [elite] : [];
  }
  return choices.slice(0, 1);
}

/** Runs one node. Returns false when the run ended (player died). */
function visitNode(state: RunState, node: SectorNode, result: RunResult, cfg: SimConfig): boolean {
  switch (node.type) {
    case 'COMBAT':
    case 'ELITE':
    case 'BOSS':
      return runCombatNode(state, node, result, cfg);
    case 'EVENT':
      runEventNode(state, node);
      return state.hp > 0;
    case 'REST':
      runRestNode(state);
      return true;
    case 'MERCHANT':
      runMerchantNode(state, node, result);
      return true;
    default:
      return true;
  }
}

// ----------------------------------------------------------------------------
// 5a. Combat nodes
// ----------------------------------------------------------------------------

/**
 * Average outcome of a deck in seeded practice fights against this sector (and the next one's
 * regulars, which is what the card is for). Every option faces the same fights and shuffles.
 */
function trialScore(state: RunState, deck: Card[], label: string): number {
  const at = getEncountersForSector;
  const rng = createRng(hashSeed(state.seed, state.sectorId, state.floor, label, 'trial'));
  const next = (state.floor >= 4 ? nextSectorId(state.sectorId) : null) ?? state.sectorId;
  const pool = [...rng.shuffle(at(next, 'NORMAL')).slice(0, 2), ...rng.shuffle(at(next, 'ELITE')).slice(0, 1), ...at(state.floor === 6 ? next : state.sectorId, 'BOSS')];
  let score = 0, n = 0;
  for (const encounter of pool) for (let k = 0; k < 3; k++) {
    const engine = new CombatEngine({
      characterClass: state.cls, deck, implants: state.implants, talents: state.talents, currentHp: state.maxHp, maxHp: state.maxHp,
      enemies: instantiateEncounter(encounter.id, state.corruption, rng, 1), rules: { ...combatRulesFor(encounter.sectorId), reinforcements: enemyFactors(encounter.sectorId, state.corruption, 1, encounter.tier === 'BOSS') }, rng: createRng(hashSeed(state.seed, encounter.id, k, state.floor)), onStateChange: () => undefined
    });
    for (let r = 0; r < 25 && !engine.getState().isCombatOver; r++) { botTurn(engine); if (!engine.getState().isCombatOver) engine.endTurn(true); }
    const s = engine.getState();
    const left = s.enemies.reduce((t, e) => t + e.hp / e.maxHp, 0) / Math.max(1, s.enemies.length + s.defeatedEnemies.length);
    score += s.result === 'VICTORY' ? 0.5 + s.playerHp / state.maxHp : -left; n++;
  }
  return score / n;
}

/** Best option by practice fights; `null` means the deck is better left as it is. */
function trialPick(state: RunState, options: Card[], build: (c: Card) => Card[], label: string): Card | null {
  const plan = state.utilityCtx.archetype;
  const themed = plan && plan.classId ? options.filter(c => plan.fit(c) > 0) : options;
  let best: Card | null = null, bestScore = trialScore(state, state.deck, label);
  for (const card of themed) {
    // A committed player gives the plan's own cards the benefit of the doubt.
    const score = trialScore(state, build(card), label) + (plan?.classId && plan.fit(card) === 2 ? 0.04 : 0);
    if (score > bestScore) { best = card; bestScore = score; }
  }
  return best;
}

let isolationChecked = false;

function runCombatNode(state: RunState, node: SectorNode, result: RunResult, cfg: SimConfig): boolean {
  // v4: GameContext resolves the encounter through the story flags right before
  // the fight starts (`resolveEncounterForFlags`), so a boss becomes its variant
  // even if the map node was drawn before the flag was set. Mirrored here.
  const encounter: EncounterDefinition = resolveEncounterVariant(node.encounterId ?? '', state.flags);
  const alertAtFight = state.alert;
  const enemies: Enemy[] = instantiateEncounter(
    encounter.id,
    state.corruption,
    nodeRng(state, node.id, 'encounter'),
    alertAtFight
  );

  const engine = new CombatEngine({
    voidExposure: getExposure(state.flags),
    rules: { ...combatRulesFor(state.sectorId), reinforcements: enemyFactors(state.sectorId, state.corruption, alertAtFight, encounter.tier === 'BOSS') },
    reviveHp: state.lastBreathUsed ? 0 : lastBreathHp(state.lab, state.maxHp),
    characterClass: state.cls,
    deck: state.deck,
    enemies,
    implants: state.implants,
    talents: state.talents,
    currentHp: state.hp,
    maxHp: state.maxHp,
    rng: nodeRng(state, node.id, 'combat'),
    onStateChange: () => undefined
  });

  // The planner's own dice, so thinking harder never changes what the game deals.
  const botRng = createRng(hashSeed(state.seed, state.sectorId, state.floor, node.id, 'planner'));
  if (cfg.bot === 'expert' && !isolationChecked) { isolationChecked = true; assertIsolated(engine); }

  const hpBefore = state.hp;
  let rounds = 0;
  let censored = false;

  while (!engine.getState().isCombatOver) {
    if (rounds >= cfg.maxRounds) {
      censored = true;
      break;
    }
    if (cfg.bot === 'expert') expertTurn(engine, botRng);
    else botTurn(engine, cfg.buildAware);
    rounds++;
    if (engine.getState().isCombatOver) break;
    result.unplayedCards += engine.getState().hand.filter(c => c.type !== 'MALWARE').length;
    engine.endTurn(true);
  }

  const s = engine.getState();
  for (const [id, stats] of Object.entries(s.resonanceStats ?? {})) {
    const total = result.resonanceStats[id] ?? (result.resonanceStats[id] = { activations: 0, damage: 0, shield: 0, energy: 0, cardsDrawn: 0, droneTurns: 0 });
    for (const key of Object.keys(stats) as (keyof ResonanceStats)[]) total[key] += stats[key];
  }
  state.hp = s.playerHp;
  if (s.revived) state.lastBreathUsed = true;
  result.totalTurns += rounds;

  if (traceBudget > 0) {
    traceBudget--;
    console.log('');
    console.log(
      `--- TRACE ${state.classId} c${state.corruption} S${state.sectorId}F${state.floor} ` +
        `${encounter.id} (${encounter.tier}) alert=${alertAtFight} hp ${hpBefore}->${s.playerHp}/${state.maxHp} ` +
        `rounds=${rounds} result=${s.result ?? 'CENSORED'} ---`
    );
    for (const line of [...s.combatLog].reverse()) console.log(`    ${line}`);
  }

  result.enemiesDefeated += s.defeatedEnemies.filter(e => !e.isSummon).length;
  const fightResult: FightRecord['result'] = censored ? 'CENSORED' : s.result === 'VICTORY' ? 'VICTORY' : 'DEFEAT';
  result.fights.push({
    sector: state.sectorId,
    floor: state.floor,
    tier: encounter.tier,
    encounterId: encounter.id,
    turns: rounds,
    hpBefore,
    hpAfter: state.hp,
    maxHp: state.maxHp,
    alert: alertAtFight,
    result: fightResult
  });

  if (censored) {
    result.outcome = 'CENSORED';
    result.killerEncounterId = encounter.id;
    result.killerTier = encounter.tier;
    return false;
  }
  if (s.result !== 'VICTORY') {
    result.outcome = 'DEATH';
    result.killerEncounterId = encounter.id;
    result.killerTier = encounter.tier;
    return false;
  }

  awardVictory(state, node, encounter, s.creditsGained);
  return true;
}

function awardVictory(
  state: RunState,
  node: SectorNode,
  encounter: EncounterDefinition,
  creditsGained: number
): void {
  const base = getEncounterRewards(encounter.id);
  let credits = base.credits + creditsGained;
  if (state.implants.some(i => i.effectId === 'BONUS_CREDITS')) credits = Math.round(credits * 1.4);
  state.credits += credits;

  state.xp += base.xp;
  state.hp = Math.min(state.maxHp, state.hp + state.lab.FIELD_MEDICINE);

  // The last boss ends the run before any reward screen.
  if (isFinalEncounter(encounter.id)) return;

  if (encounter.tier === 'ELITE' || encounter.tier === 'BOSS') {
    const choices = generateImplantChoices(nodeRng(state, node.id, 'implants'), state.implants.map(i => i.id), 3, state.expansions);
    if (choices.length > 0) acquireImplant(state, bestImplant(state, choices));
  }

  const offer = (label: string) => generateCardRewards(nodeRng(state, node.id, label), state.classId, encounter.tier, 3, state.expansions);
  // A hand of cards nobody wants is what the rerolls are for.
  if (!takeCard(state, offer('cards'), node.id) && state.rerollsUsed < state.lab.REROLL && state.deck.length < 12) {
    state.rerollsUsed++;
    takeCard(state, offer(`cards:swap${state.rerollsUsed}`), node.id);
  }
  gainLevels(state, node.id);
}

/** Adds the offered card the drafting style wants, if any. */
function takeCard(state: RunState, cards: Card[], nodeId: string): boolean {
  const plan = state.utilityCtx.archetype;
  if (!cards.length || plan?.mode === 'none' || state.deck.length >= (plan?.maxDeck ?? DECK_SIZE_CAP)) return false;
  let pick: Card | null;
  if (plan?.mode === 'random') pick = nodeRng(state, nodeId, 'random-pick').pick(cards);
  else if (state.draft === 'trial') pick = trialPick(state, cards, c => [...state.deck, c], nodeId);
  else {
    const best = cards.map(c => ({ card: c, utility: cardUtility(c, state.utilityCtx) })).sort((a, b) => b.utility - a.utility)[0];
    pick = best.utility >= 0.9 * deckAverageUtility(state.deck, state.utilityCtx) ? best.card : null;
  }
  if (pick) state.deck.push(newDeckCard(state, pick.baseId, pick.level || 0));
  return !!pick;
}

/** One talent per level gained, with the labels GameContext uses for its draws. */
function gainLevels(state: RunState, nodeId: string): void {
  const level = Math.min(MAX_LEVEL, getLevelForXp(state.xp));
  const gained = Math.max(0, level - state.level);
  state.level = level;
  const support = stateSupport(state);
  const score = (t: Talent) => talentScore(t, state.classId, support, state.utilityCtx.archetype);
  for (let pending = gained; pending > 0; pending--) {
    const choices = rollTalentChoices(nodeRng(state, nodeId, `talents:${level}:${pending}`), state.classId, level, state.talents.map(t => t.id), 3, state.expansions);
    if (choices.length === 0) continue;
    const pick = [...choices].sort((a, b) => score(b) - score(a))[0];
    state.talents.push(pick);
    if (pick.effectId === 'MAX_HP_UP') {
      const bonus = pick.value ?? 10;
      state.maxHp += bonus;
      state.hp = Math.min(state.maxHp, state.hp + bonus);
    }
  }
}

const stateSupport = (state: RunState): Support => supportOf(state.deck, state.cls.weapon, state.cls.subclass);

const bestImplant = (state: RunState, choices: CyberwareImplant[]): CyberwareImplant => {
  const support = stateSupport(state);
  const score = (i: CyberwareImplant) => implantScore(i, state.classId, support, state.utilityCtx.archetype);
  return [...choices].sort((a, b) => score(b) - score(a))[0];
};

function acquireImplant(state: RunState, implant: CyberwareImplant): void {
  if (state.implants.some(i => i.id === implant.id)) return;
  state.implants.push(implant);
  if (implant.effectId === 'MAX_HP_BOOST') {
    const bonus = implant.value ?? 18;
    state.maxHp += bonus;
    state.hp = Math.min(state.maxHp, state.hp + bonus);
  }
}

// ----------------------------------------------------------------------------
// 5b. Story events
// ----------------------------------------------------------------------------

/**
 * Fixed policy from SIM-SPEC section 5 plus the v4 Echo-4 chain (SPEC-v4 §3).
 * Only options the run can actually see are eligible: GameContext hides an
 * option whose `requires` does not hold (`withAvailableOptions`), so the bot
 * picks from the same filtered list.
 */
function chooseEventOption(state: RunState, eventId: string): StoryEventOption | null {
  const event = STORY_EVENTS[eventId] ?? STORY_EVENTS.DERELICT_AI_CORE;
  const options = event.options.filter(o => flagConditionHolds(state.flags, o.requires));
  if (options.length === 0) return null;
  const byId = (id: string) => options.find(o => o.id === id) ?? null;
  const fallback = (option: StoryEventOption | null) => option ?? options[0];

  switch (event.id) {
    // v4: hosting Echo-4 costs 6 HP but pays for the whole run (1 WEAK on every
    // enemy at combat start) and opens the chain; a fragile run sells instead.
    case 'DERELICT_AI_CORE':
      return fallback(state.hp >= 30 ? byId('opt_host') : byId('opt_sell'));
    case 'ECHO_SIGNAL':
      return fallback(byId('opt_signal_sabotage'));
    case 'ECHO_BUYBACK':
      // 80 credits for the implant, but only out of a comfortable balance.
      return fallback(state.credits >= 120 ? byId('opt_buyback_pay') : byId('opt_buyback_refuse'));
    case 'ECHO_REBOOT':
      return fallback(state.hp >= state.maxHp * 0.6 ? byId('opt_reboot_run') : byId('opt_reboot_leave'));
    case 'ECHO_HORIZON':
      return fallback(byId('opt_horizon_map'));

    case 'CYBER_BLACK_MARKET':
      return fallback(state.credits >= 50 ? byId('opt_buy_secret') : byId('opt_leave'));
    case 'ABANDONED_MED_BAY':
      if (state.hp < state.maxHp * 0.8) return fallback(byId('opt_heal_full'));
      if (state.deck.some(c => c.type === 'MALWARE')) return fallback(byId('opt_clean_deck'));
      return fallback(byId('opt_stims'));
    case 'CYBER_DOC': {
      const ownsArmor = state.implants.some(i => i.id === 'REACTIVE_ARMOR_TILES');
      if (state.credits >= 60 && !ownsArmor) return fallback(byId('opt_doc_armor'));
      if (state.hp < state.maxHp - 15 && state.credits >= 20) return fallback(byId('opt_doc_calibration'));
      return fallback(byId('opt_doc_leave'));
    }
    case 'QUANTUM_ANOMALY':
      return fallback(byId('opt_void_shield'));

    // 3.0 events: heal when hurt, otherwise take the lasting reward if the HP
    // price leaves a healthy run, otherwise the credits.
    case 'HYDROPONIC_GARDEN':
      if (state.hp < state.maxHp * 0.6) return fallback(byId('opt_garden_eat'));
      if (state.cls.id === 'NANO_MANCER') return fallback(byId('opt_garden_nano'));
      return fallback(state.credits >= 20 ? byId('opt_garden_water') : byId('opt_garden_loot'));
    case 'CRYO_SLEEPERS':
      return fallback(state.hp < state.maxHp * 0.7 ? byId('opt_sleepers_drain') : byId('opt_sleepers_open'));
    case 'SEALED_CONTAINER':
      return fallback(state.hp >= state.maxHp * 0.6 ? byId('opt_container_cut') : byId('opt_container_listen'));
    case 'FIGHT_PIT':
      if (state.cls.id === 'EXO_DREADNOUGHT') return fallback(byId('opt_pit_exo'));
      return fallback(state.hp >= state.maxHp * 0.75 ? byId('opt_pit_fight') : byId('opt_pit_leave'));
    case 'GHOST_TRAIN':
      return fallback(state.hp < state.maxHp * 0.6 ? byId('opt_train_sleep') : byId('opt_train_search'));
    case 'CABLE_SHRINE':
      if (state.credits >= 40) return fallback(byId('opt_shrine_offer'));
      if (state.cls.id === 'CYBER_OPERATIVE') return fallback(byId('opt_shrine_cyber'));
      return fallback(state.hp >= state.maxHp * 0.6 ? byId('opt_shrine_connect') : byId('opt_shrine_burn'));
    case 'MIRROR_SHIP':
      if (state.cls.id === 'VOID_STALKER') return fallback(byId('opt_mirror_void'));
      return fallback(state.hp >= state.maxHp * 0.6 ? byId('opt_mirror_strip') : byId('opt_mirror_close'));
    case 'BLIND_OBSERVATORY':
      return fallback(state.hp < state.maxHp * 0.75 ? byId('opt_obs_paint') : byId('opt_obs_look'));
    case 'TIME_WELL':
      return fallback(state.hp < state.maxHp * 0.7 && state.credits >= 30 ? byId('opt_well_rewind') : byId('opt_well_drop'));
    default:
      return bestValueOption(state, options);
  }
}

/** For events without a policy of their own: what each option is worth to this run. */
function bestValueOption(state: RunState, options: StoryEventOption[]): StoryEventOption {
  const worth = (o: StoryEventOption['successOutcome']) => {
    const hp = o.hpDelta ?? 0;
    return (hp >= 0 ? Math.min(hp, state.maxHp - state.hp) : hp * (state.hp + hp < state.maxHp * 0.45 ? 4 : 1.1)) + (o.creditsDelta ?? 0) * 0.3 +
      (o.gainCardId ? (CARD_DATABASE[o.gainCardId]?.type === 'MALWARE' ? -12 : 9) : 0) + (o.gainImplantId && !state.implants.some(i => i.id === o.gainImplantId) ? 28 : 0) +
      (o.removeCardPrompt ? 9 : 0) + (o.weaponDamageDelta ?? 0) * 9;
  };
  const value = (o: StoryEventOption) => (o.successRate ?? 1) * worth(o.successOutcome) + (1 - (o.successRate ?? 1)) * worth(o.failureOutcome ?? o.successOutcome);
  const open = (o: StoryEventOption) => !o.check || (o.check.type === 'CREDITS' ? state.credits >= o.check.value : o.check.type === 'HP_MIN' ? state.hp >= o.check.value : state.classId === o.check.value);
  return options.filter(open).sort((a, b) => value(b) - value(a))[0] ?? options[0];
}

function runEventNode(state: RunState, node: SectorNode): void {
  const eventId = node.eventId ?? 'DERELICT_AI_CORE';
  const option = chooseEventOption(state, eventId);
  if (!option) return;

  const rng = nodeRng(state, node.id, `event:${option.id}`);
  const success = rng.next() <= (option.successRate ?? 1.0);
  const outcome = success ? option.successOutcome : option.failureOutcome ?? option.successOutcome;

  // v4 SPEC §3: flags are merged first (they gate the rest of the chain, the
  // boss variants and the epilogue) and the weapon buff is permanent for the run.
  if (outcome.setFlags && Object.keys(outcome.setFlags).length > 0) {
    state.flags = { ...state.flags, ...outcome.setFlags };
  }
  if (outcome.weaponDamageDelta) {
    const weapon: Weapon = {
      ...state.cls.weapon,
      damage: (state.cls.weapon.damage ?? 0) + outcome.weaponDamageDelta
    };
    state.cls = { ...state.cls, weapon };
  }

  if (outcome.creditsDelta) state.credits = Math.max(0, state.credits + outcome.creditsDelta);
  if (outcome.hpDelta) {
    state.hp = Math.min(state.maxHp, state.hp + outcome.hpDelta);
    if (state.hp <= 0) return;
  }
  if (outcome.gainCardId) state.deck.push(newDeckCard(state, outcome.gainCardId));
  if (outcome.gainImplantId && IMPLANTS_DATABASE[outcome.gainImplantId]) {
    acquireImplant(state, IMPLANTS_DATABASE[outcome.gainImplantId]);
  }
  if (outcome.removeCardPrompt) {
    const malwareIndex = state.deck.findIndex(c => c.type === 'MALWARE');
    if (malwareIndex !== -1) {
      state.deck.splice(malwareIndex, 1);
    } else if (state.deck.length > 4) {
      let starterIndex = state.deck.findIndex(
        c => c.baseId === 'KINETIC_STRIKE' || c.baseId === 'NANITE_SWARM' || c.baseId === 'VOID_DART'
      );
      if (starterIndex === -1) starterIndex = 0;
      state.deck.splice(starterIndex, 1);
    }
  }
}

// ----------------------------------------------------------------------------
// 5c. Rest and merchant
// ----------------------------------------------------------------------------

function bestUpgradeTarget(state: RunState): Card | null {
  const candidates = state.deck.filter(c => (c.level || 0) < 2 && c.type !== 'MALWARE');
  if (candidates.length === 0) return null;
  if (state.draft === 'trial') {
    const distinct = candidates.filter((c, i) => candidates.findIndex(o => o.baseId === c.baseId && o.level === c.level) === i)
      .sort((a, b) => cardUtility(b, state.utilityCtx) - cardUtility(a, state.utilityCtx)).slice(0, 5);
    return trialPick(state, distinct, c => state.deck.map(o => (o.id === c.id ? upgradeCard(o) : o)), 'upgrade') ?? distinct[0];
  }
  return candidates
    .map(c => ({ card: c, utility: cardUtility(c, state.utilityCtx) }))
    .sort((a, b) => b.utility - a.utility)[0].card;
}

function upgradeInPlace(state: RunState, card: Card): void {
  const index = state.deck.findIndex(c => c.id === card.id);
  if (index === -1) return;
  state.deck[index] = upgradeCard(state.deck[index]);
}

function runRestNode(state: RunState): void {
  if (state.hp < state.maxHp * 0.65) {
    const heal = Math.round(state.maxHp * REST_HEAL_FRACTION);
    state.hp = Math.min(state.maxHp, state.hp + heal);
    return;
  }
  const target = bestUpgradeTarget(state);
  if (target) upgradeInPlace(state, target);
  else state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * REST_HEAL_FRACTION));
}

function runMerchantNode(state: RunState, node: SectorNode, result: RunResult): void {
  const creditsBefore = state.credits;
  const inventory = generateShopInventory(
    nodeRng(state, node.id, 'shop'),
    state.classId,
    state.implants.map(i => i.id),
    state.cls.weapon.id,
    state.expansions
  );

  const plan = state.utilityCtx.archetype;
  if ((state.utilityCtx.loadout || plan) && state.deck.length > 5) {
    const cost = priceOf(45, state.corruption);
    const avg = deckAverageUtility(state.deck, state.utilityCtx);
    const dropped = state.draft === 'trial' && state.credits >= cost ? trialPick({ ...state, utilityCtx: {} }, state.deck.filter((c, i) => state.deck.findIndex(o => o.baseId === c.baseId) === i).sort((a, b) => cardUtility(a, state.utilityCtx) - cardUtility(b, state.utilityCtx)).slice(0, 4), c => state.deck.filter(o => o.id !== c.id), 'remove') : null;
    if (dropped) {
      state.deck = state.deck.filter(c => c.id !== dropped.id);
      state.credits -= cost;
      result.cardsRemoved++;
    }
    const worst = [...state.deck].sort((a, b) => cardUtility(a, state.utilityCtx) - cardUtility(b, state.utilityCtx))[0];
    if (state.draft === 'score' && state.credits >= cost && (worst.type === 'MALWARE' || cardUtility(worst, state.utilityCtx) < avg * (plan ? .75 : .5))) {
      state.deck = state.deck.filter(c => c.id !== worst.id);
      state.credits -= cost;
      result.cardsRemoved++;
    }
  }

  // 1. One card upgrade.
  const upgradeCost = priceOf(UPGRADE_COST, state.corruption);
  if (state.credits >= upgradeCost) {
    const target = bestUpgradeTarget(state);
    if (target) {
      upgradeInPlace(state, target);
      state.credits -= upgradeCost;
    }
  }

  // 2. Best affordable implant.
  const implants = [...inventory.implants]
    .filter(i => !state.implants.some(owned => owned.id === i.id))
    .sort((a, b) => implantScore(b, state.classId, stateSupport(state), state.utilityCtx.archetype) - implantScore(a, state.classId, stateSupport(state), state.utilityCtx.archetype));
  for (const implant of implants) {
    const cost = priceOf(implant.costInShop ?? 75, state.corruption);
    if (state.credits >= cost) {
      state.credits -= cost;
      acquireImplant(state, implant);
      break;
    }
  }

  // 3. A card clearly better than what the deck already holds.
  if (state.deck.length < (plan?.maxDeck ?? DECK_SIZE_CAP) && !plan?.mode) {
    const avg = deckAverageUtility(state.deck, state.utilityCtx);
    const affordable = inventory.cards.filter(c => state.credits >= priceOf(c.costInShop ?? 40, state.corruption));
    const tried = state.draft === 'trial' ? trialPick(state, affordable, c => [...state.deck, c], 'shop') : null;
    if (tried) {
      state.credits -= priceOf(tried.costInShop ?? 40, state.corruption);
      state.deck.push(newDeckCard(state, tried.baseId, tried.level || 0));
    }
    const ranked = state.draft === 'trial' ? [] : inventory.cards
      .map(c => ({ card: c, utility: cardUtility(c, state.utilityCtx), cost: priceOf(c.costInShop ?? 40, state.corruption) }))
      .sort((a, b) => b.utility - a.utility);
    for (const entry of ranked) {
      if (entry.utility > 1.1 * avg && state.credits >= entry.cost) {
        state.credits -= entry.cost;
        state.deck.push(newDeckCard(state, entry.card.baseId, entry.card.level || 0));
        break;
      }
    }
  }

  // 4-6. The v4 forge (SPEC-v4 §1 and §5), in the same order the player would
  //      reasonably work through the tabs: sharpen the best attack, reroll the
  //      dead weight, then consider the weapon on offer.
  runForge(state, node, inventory.weapon ?? null, result);
  result.creditsSpent += creditsBefore - state.credits;
}

// ----------------------------------------------------------------------------
// 5d. Forge (v4): enchant, transform, weapon
// ----------------------------------------------------------------------------

/**
 * Every price here goes through `priceOf`, which is `GameContext.forgePrice`:
 * base cost, +30% from corruption 3 up.
 */
function runForge(state: RunState, node: SectorNode, weaponOffer: Weapon | null, result: RunResult): void {
  // 4. Enchant the best attack card in the deck with the offer that improves it
  //    most. Offers use the same rng label GameContext rolls them with, so the
  //    simulator sees exactly what the forge would show for this seed.
  const enchantCost = priceOf(ENCHANT_PRICE, state.corruption);
  if (state.credits >= ENCHANT_BUDGET && state.credits >= enchantCost) {
    const attacks = state.deck
      .filter(c => c.type === 'ATTACK' && !c.enchantment)
      .map(c => ({ card: c, utility: cardUtility(c, state.utilityCtx) }))
      .sort((a, b) => b.utility - a.utility);

    for (const entry of attacks) {
      const offers = rollEnchantmentOffers(nodeRng(state, node.id, `enchant:${entry.card.baseId}:${state.deck.findIndex(c => c.id === entry.card.id)}`), entry.card);
      if (offers.length === 0) continue;

      let best: { card: Card; utility: number } | null = null;
      for (const offer of offers) {
        const enchanted = applyEnchantment(entry.card, offer.id);
        if (enchanted === entry.card) continue; // not applicable after all
        const utility = cardUtility(enchanted, state.utilityCtx);
        if (!best || utility > best.utility) best = { card: enchanted, utility };
      }
      if (!best) continue;

      const index = state.deck.findIndex(c => c.id === entry.card.id);
      if (index === -1) continue;
      state.deck[index] = best.card;
      state.credits -= enchantCost;
      result.enchantsBought += 1;
      break;
    }
  }

  // 5. Reroll the worst card when it is dragging the deck down.
  const transformCost = priceOf(TRANSFORM_PRICE, state.corruption);
  if (state.credits >= TRANSFORM_BUDGET && state.credits >= transformCost && state.deck.length > 0) {
    const avg = deckAverageUtility(state.deck, state.utilityCtx);
    const worst = state.deck
      .map(c => ({ card: c, utility: cardUtility(c, state.utilityCtx) }))
      .sort((a, b) => a.utility - b.utility)[0];

    if (worst && worst.utility < TRANSFORM_UTILITY_RATIO * avg) {
      const replacement = transformCard(
        nodeRng(state, node.id, `transform:${worst.card.baseId}:${state.deck.findIndex(c => c.id === worst.card.id)}`),
        worst.card,
        state.classId,
        state.expansions
      );
      const index = state.deck.findIndex(c => c.id === worst.card.id);
      if (index !== -1 && replacement && replacement.baseId !== worst.card.baseId) {
        state.deck[index] = adoptCard(state, replacement);
        state.credits -= transformCost;
        result.transformsBought += 1;
      }
    }
  }

  // 6. The weapon on offer, only when it strictly beats the current one on
  //    damage per energy (a pure shield/status weapon never wins this test).
  if (weaponOffer) {
    const cost = priceOf(weaponOffer.costInShop ?? DEFAULT_WEAPON_COST, state.corruption);
    const loadout = state.utilityCtx.loadout?.();
    const wanted = state.utilityCtx.archetype?.weapons ?? [];
    const weaponValue = (w: Weapon) => (wanted.includes(w.id) ? 6 : 0) + damagePerEnergy(w) + (loadout ? buildWeaponBonus(w, loadout) + (w.shield ?? 0) * .4 : 0);
    if (state.credits >= cost && weaponValue(weaponOffer) > weaponValue(state.cls.weapon)) {
      state.credits -= cost;
      state.cls = { ...state.cls, weapon: { ...overclockWeapon(weaponOffer, state.lab), currentCooldown: 0 } };
      result.weaponsBought += 1;
    }
  }
}

function damagePerEnergy(weapon: Weapon): number {
  return (weapon.damage ?? 0) / Math.max(1, weapon.energyCost);
}

// ============================================================================
// 6. Aggregation and reporting
// ============================================================================

const Z_95 = 1.959963985;

/** Wilson score interval for a binomial proportion. */
function wilson(successes: number, total: number): { low: number; high: number } {
  if (total === 0) return { low: 0, high: 0 };
  const p = successes / total;
  const z2 = Z_95 * Z_95;
  const denom = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denom;
  const margin = (Z_95 * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom;
  return { low: Math.max(0, center - margin), high: Math.min(1, center + margin) };
}

interface TierStat {
  fights: number;
  turns: number;
  hpLossPct: number;
}

interface CellSummary {
  classId: string;
  corruption: number;
  policy: PolicyName;
  runs: number;
  wins: number;
  winRate: number;
  ciLow: number;
  ciHigh: number;
  censored: number;
  avgDepth: number;
  avgLevel: number;
  avgDeck: number;
  avgCredits: number;
  tiers: Record<EncounterTier, TierStat>;
  killers: Array<{ encounterId: string; deaths: number }>;
  deathsByFloor: Record<string, number>;
  // --- v4 ---
  /** Mean of `highestAlert` over the cell's runs (SPEC-v4 §4). */
  avgAlert: number;
  /** Share of runs that ended with Echo-4 hosted (SPEC-v4 §3). */
  echoHostedShare: number;
  /** Share of runs that hacked Malakor / mapped the Singularity. */
  malakorHackedShare: number;
  singularityMappedShare: number;
  avgEnchants: number;
  avgTransforms: number;
  avgWeapons: number;
}

function summarise(classId: string, corruption: number, policy: PolicyName, runs: RunResult[]): CellSummary {
  const wins = runs.filter(r => r.outcome === 'WIN').length;
  const censored = runs.filter(r => r.outcome === 'CENSORED').length;
  const ci = wilson(wins, runs.length);

  const tiers: Record<EncounterTier, TierStat> = {
    NORMAL: { fights: 0, turns: 0, hpLossPct: 0 },
    ELITE: { fights: 0, turns: 0, hpLossPct: 0 },
    BOSS: { fights: 0, turns: 0, hpLossPct: 0 }
  };
  for (const run of runs) {
    for (const fight of run.fights) {
      const t = tiers[fight.tier];
      t.fights += 1;
      t.turns += fight.turns;
      t.hpLossPct += ((fight.hpBefore - fight.hpAfter) / Math.max(1, fight.maxHp)) * 100;
    }
  }

  const killerCounts = new Map<string, number>();
  const deathsByFloor: Record<string, number> = {};
  for (const run of runs) {
    if (run.outcome === 'WIN' || !run.killerEncounterId) continue;
    killerCounts.set(run.killerEncounterId, (killerCounts.get(run.killerEncounterId) ?? 0) + 1);
    const key = `S${run.sector}F${run.floor}`;
    deathsByFloor[key] = (deathsByFloor[key] ?? 0) + 1;
  }

  const mean = (fn: (r: RunResult) => number) =>
    runs.length === 0 ? 0 : runs.reduce((acc, r) => acc + fn(r), 0) / runs.length;

  return {
    classId,
    corruption,
    policy,
    runs: runs.length,
    wins,
    winRate: runs.length === 0 ? 0 : wins / runs.length,
    ciLow: ci.low,
    ciHigh: ci.high,
    censored,
    avgDepth: mean(r => r.depth),
    avgLevel: mean(r => r.level),
    avgDeck: mean(r => r.deckSize),
    avgCredits: mean(r => r.credits),
    tiers,
    killers: [...killerCounts.entries()]
      .map(([encounterId, deaths]) => ({ encounterId, deaths }))
      .sort((a, b) => b.deaths - a.deaths)
      .slice(0, 5),
    deathsByFloor,
    avgAlert: mean(r => r.highestAlert),
    echoHostedShare: mean(r => (r.flags.echo === 'hosted' ? 1 : 0)),
    malakorHackedShare: mean(r => (r.flags.malakorHacked === true ? 1 : 0)),
    singularityMappedShare: mean(r => (r.flags.singularityMapped === true ? 1 : 0)),
    avgEnchants: mean(r => r.enchantsBought),
    avgTransforms: mean(r => r.transformsBought),
    avgWeapons: mean(r => r.weaponsBought)
  };
}

const pad = (v: string | number, w: number) => String(v).padEnd(w);
const padL = (v: string | number, w: number) => String(v).padStart(w);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const avg = (stat: TierStat, field: 'turns' | 'hpLossPct') =>
  stat.fights === 0 ? '   -' : (stat[field] / stat.fights).toFixed(1);

const TABLE_WIDTH = 150;

function printTable(cells: CellSummary[]): void {
  console.log('');
  console.log('='.repeat(TABLE_WIDTH));
  console.log('VOIDCASTER v4 — balance simulation');
  console.log('='.repeat(TABLE_WIDTH));
  console.log(
    pad('CLASS', 18) +
      padL('CORR', 5) +
      '  ' +
      pad('POLICY', 8) +
      padL('RUNS', 5) +
      padL('WINS', 5) +
      padL('WIN%', 7) +
      padL('95% CI', 18) +
      padL('DEPTH', 7) +
      padL('LVL', 5) +
      padL('DECK', 6) +
      padL('CRED', 6) +
      padL('CENS', 6) +
      padL('ALERT', 7) +
      padL('ECHO', 7) +
      '  ' +
      pad('TURNS N/E/B', 16) +
      pad('HP% N/E/B', 18)
  );
  console.log('-'.repeat(TABLE_WIDTH));

  for (const cell of cells) {
    const turns = `${avg(cell.tiers.NORMAL, 'turns')}/${avg(cell.tiers.ELITE, 'turns')}/${avg(cell.tiers.BOSS, 'turns')}`;
    const hp = `${avg(cell.tiers.NORMAL, 'hpLossPct')}/${avg(cell.tiers.ELITE, 'hpLossPct')}/${avg(cell.tiers.BOSS, 'hpLossPct')}`;
    console.log(
      pad(cell.classId, 18) +
        padL(cell.corruption, 5) +
        '  ' +
        pad(cell.policy, 8) +
        padL(cell.runs, 5) +
        padL(cell.wins, 5) +
        padL(pct(cell.winRate), 7) +
        padL(`[${pct(cell.ciLow)} .. ${pct(cell.ciHigh)}]`, 18) +
        padL(cell.avgDepth.toFixed(1), 7) +
        padL(cell.avgLevel.toFixed(1), 5) +
        padL(cell.avgDeck.toFixed(1), 6) +
        padL(Math.round(cell.avgCredits), 6) +
        padL(cell.censored, 6) +
        padL(cell.avgAlert.toFixed(2), 7) +
        padL(pct(cell.echoHostedShare), 7) +
        '  ' +
        pad(turns, 16) +
        pad(hp, 18)
    );
  }
  console.log('-'.repeat(TABLE_WIDTH));
  console.log('DEPTH = 1..18 linear progress ((sector-1)*6 + floor). TURNS/HP% are per fight, by tier NORMAL/ELITE/BOSS.');
  console.log('ALERT = average highest alert reached (0-5). ECHO = share of runs that hosted Echo-4.');
}

/**
 * Boss lethality per encounter id (SPEC-v4 §7 target: 5-12% each, with
 * NEXUS <= Malakor <= Singularity). Story variants are reported separately from
 * their base encounter because they are genuinely different fights.
 */
function printBossLethality(all: RunResult[]): void {
  interface BossStat {
    fights: number;
    deaths: number;
    turns: number;
    hp: number;
  }
  const bosses = new Map<string, BossStat>();
  for (const run of all) {
    for (const f of run.fights) {
      if (f.tier !== 'BOSS') continue;
      const stat = bosses.get(f.encounterId) ?? { fights: 0, deaths: 0, turns: 0, hp: 0 };
      stat.fights += 1;
      if (f.result !== 'VICTORY') stat.deaths += 1;
      stat.turns += f.turns;
      stat.hp += ((f.hpBefore - f.hpAfter) / Math.max(1, f.maxHp)) * 100;
      bosses.set(f.encounterId, stat);
    }
  }

  console.log('');
  console.log('BOSS LETHALITY (all cells)   target 5-12% each, NEXUS <= Malakor <= Singularity');
  console.log('-'.repeat(TABLE_WIDTH));
  console.log(pad('ENCOUNTER', 34) + padL('FIGHTS', 8) + padL('DEATHS', 8) + padL('LETHAL%', 9) + padL('AVG TURNS', 12) + padL('AVG HP%', 10));
  const order = [
    's1_boss_nexus',
    's1_boss_matriarch',
    's2_boss_malakor',
    's2_boss_malakor_hacked',
    's2_boss_vesper',
    's3_boss_singularity',
    's3_boss_singularity_mapped',
    's3_boss_choir'
  ];
  const ids = [...bosses.keys()].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  for (const id of ids) {
    const s = bosses.get(id)!;
    console.log(
      pad(id, 34) +
        padL(s.fights, 8) +
        padL(s.deaths, 8) +
        padL(pct(s.deaths / Math.max(1, s.fights)), 9) +
        padL((s.turns / Math.max(1, s.fights)).toFixed(1), 12) +
        padL((s.hp / Math.max(1, s.fights)).toFixed(1), 10)
    );
  }
  console.log('-'.repeat(TABLE_WIDTH));
}

/** The deadliest encounters overall: fights, defeats and lethality per id. */
function printEncounterLethality(all: RunResult[], top: number = 12): void {
  const stats = new Map<string, { tier: EncounterTier; fights: number; deaths: number; turns: number; hp: number }>();
  for (const run of all) {
    for (const f of run.fights) {
      const s = stats.get(f.encounterId) ?? { tier: f.tier, fights: 0, deaths: 0, turns: 0, hp: 0 };
      s.fights += 1;
      if (f.result !== 'VICTORY') s.deaths += 1;
      s.turns += f.turns;
      s.hp += ((f.hpBefore - f.hpAfter) / Math.max(1, f.maxHp)) * 100;
      stats.set(f.encounterId, s);
    }
  }

  console.log('');
  console.log(`ENCOUNTER LETHALITY (top ${top} by lethality, min 40 fights)`);
  console.log('-'.repeat(TABLE_WIDTH));
  console.log(pad('ENCOUNTER', 34) + pad('TIER', 8) + padL('FIGHTS', 8) + padL('DEATHS', 8) + padL('LETHAL%', 9) + padL('AVG TURNS', 12) + padL('AVG HP%', 10));
  [...stats.entries()]
    .filter(([, s]) => s.fights >= 40)
    .sort((a, b) => b[1].deaths / b[1].fights - a[1].deaths / a[1].fights)
    .slice(0, top)
    .forEach(([id, s]) => {
      console.log(
        pad(id, 34) +
          pad(s.tier, 8) +
          padL(s.fights, 8) +
          padL(s.deaths, 8) +
          padL(pct(s.deaths / s.fights), 9) +
          padL((s.turns / s.fights).toFixed(1), 12) +
          padL((s.hp / s.fights).toFixed(1), 10)
      );
    });
  console.log('-'.repeat(TABLE_WIDTH));
}

/** Aggregated v4 story / alert / forge picture, one line per corruption level. */
function printStorySummary(cells: CellSummary[]): void {
  console.log('');
  console.log('STORY, ALERT AND FORGE (per corruption x policy, averaged over classes)');
  console.log('-'.repeat(TABLE_WIDTH));
  console.log(
    padL('CORR', 5) +
      '  ' +
      pad('POLICY', 8) +
      padL('AVG ALERT', 11) +
      padL('ECHO HOST', 11) +
      padL('MALAKOR', 10) +
      padL('MAPPED', 9) +
      padL('ENCHANTS', 10) +
      padL('TRANSF', 9) +
      padL('WEAPONS', 9)
  );
  const keys = [...new Set(cells.map(c => `${c.corruption}|${c.policy}`))];
  for (const key of keys) {
    const group = cells.filter(c => `${c.corruption}|${c.policy}` === key);
    const m = (fn: (c: CellSummary) => number) => group.reduce((a, c) => a + fn(c), 0) / group.length;
    const [corr, policy] = key.split('|');
    console.log(
      padL(corr, 5) +
        '  ' +
        pad(policy, 8) +
        padL(m(c => c.avgAlert).toFixed(2), 11) +
        padL(pct(m(c => c.echoHostedShare)), 11) +
        padL(pct(m(c => c.malakorHackedShare)), 10) +
        padL(pct(m(c => c.singularityMappedShare)), 9) +
        padL(m(c => c.avgEnchants).toFixed(2), 10) +
        padL(m(c => c.avgTransforms).toFixed(2), 9) +
        padL(m(c => c.avgWeapons).toFixed(2), 9)
    );
  }
  console.log('-'.repeat(TABLE_WIDTH));
}

function printKillers(cells: CellSummary[]): void {
  console.log('');
  console.log('TOP KILLER ENCOUNTERS (per class, all corruptions and policies)');
  console.log('-'.repeat(TABLE_WIDTH));

  const perClass = new Map<string, Map<string, number>>();
  const perClassFloor = new Map<string, Map<string, number>>();
  for (const cell of cells) {
    const bucket = perClass.get(cell.classId) ?? new Map<string, number>();
    for (const k of cell.killers) bucket.set(k.encounterId, (bucket.get(k.encounterId) ?? 0) + k.deaths);
    perClass.set(cell.classId, bucket);

    const floors = perClassFloor.get(cell.classId) ?? new Map<string, number>();
    for (const [key, count] of Object.entries(cell.deathsByFloor)) {
      floors.set(key, (floors.get(key) ?? 0) + count);
    }
    perClassFloor.set(cell.classId, floors);
  }

  for (const [classId, bucket] of perClass) {
    const top = [...bucket.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const floors = [...(perClassFloor.get(classId) ?? new Map()).entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    console.log(pad(classId, 18) + top.map(([id, n]) => `${id} x${n}`).join('   '));
    console.log(pad('', 18) + 'deaths by floor: ' + floors.map(([k, n]) => `${k}:${n}`).join('  '));
  }
  console.log('-'.repeat(TABLE_WIDTH));
}

function printTierTotals(all: RunResult[]): void {
  const tiers: Record<EncounterTier, { fights: number; turns: number; hp: number; losses: number }> = {
    NORMAL: { fights: 0, turns: 0, hp: 0, losses: 0 },
    ELITE: { fights: 0, turns: 0, hp: 0, losses: 0 },
    BOSS: { fights: 0, turns: 0, hp: 0, losses: 0 }
  };
  for (const run of all) {
    for (const f of run.fights) {
      const t = tiers[f.tier];
      t.fights++;
      t.turns += f.turns;
      t.hp += ((f.hpBefore - f.hpAfter) / Math.max(1, f.maxHp)) * 100;
      if (f.result !== 'VICTORY') t.losses++;
    }
  }
  console.log('');
  console.log('FIGHTS BY TIER (all cells)');
  console.log('-'.repeat(TABLE_WIDTH));
  console.log(pad('TIER', 10) + padL('FIGHTS', 8) + padL('AVG TURNS', 12) + padL('AVG HP LOSS%', 14) + padL('LOSS RATE', 12) + '   TARGET (SPEC 0)');
  const targets: Record<EncounterTier, string> = {
    NORMAL: '4-6 turns',
    ELITE: '6-9 turns',
    BOSS: '8-12 turns'
  };
  (['NORMAL', 'ELITE', 'BOSS'] as EncounterTier[]).forEach(tier => {
    const t = tiers[tier];
    console.log(
      pad(tier, 10) +
        padL(t.fights, 8) +
        padL(t.fights ? (t.turns / t.fights).toFixed(2) : '-', 12) +
        padL(t.fights ? (t.hp / t.fights).toFixed(1) : '-', 14) +
        padL(t.fights ? pct(t.losses / t.fights) : '-', 12) +
        '   ' +
        targets[tier]
    );
  });
  console.log('-'.repeat(TABLE_WIDTH));
}

// ============================================================================
// 7. Determinism self-check
// ============================================================================

function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Canonical form of a run. Card *instance ids* are deliberately excluded: they
 * come from a process-global monotonic counter in data/cards.ts, so they differ
 * between the two passes of the self-check without any gameplay difference.
 */
function runFingerprint(r: RunResult): string {
  return [
    r.classId,
    r.corruption,
    r.policy,
    r.runIndex,
    r.seed,
    r.outcome,
    r.sector,
    r.floor,
    r.level,
    r.xp,
    r.credits,
    r.deckSize,
    r.hp,
    r.maxHp,
    r.implants.join('+'),
    r.talents.join('+'),
    r.killerEncounterId ?? '-',
    r.highestAlert,
    flagSummary(r.flags),
    `${r.enchantsBought}/${r.transformsBought}/${r.weaponsBought}`,
    r.hpTrajectory.join(','),
    r.fights
      .map(f => `${f.tier}:${f.encounterId}:a${f.alert}:${f.turns}:${f.hpBefore}>${f.hpAfter}:${f.result}`)
      .join('|')
  ].join(';');
}

/** Compact, stable rendering of the three flags the report cares about. */
function flagSummary(flags: StoryFlags): string {
  const echo = typeof flags.echo === 'string' ? flags.echo : 'none';
  return `echo=${echo},malakorHacked=${flags.malakorHacked === true},singularityMapped=${flags.singularityMapped === true}`;
}

function determinismBattery(baseSeed: number, maxRounds: number): string {
  const parts: string[] = [];
  for (const classId of CHARACTER_CLASSES.map(c => c.id)) {
    for (const corruption of [0, 2]) {
      for (const policy of ['prudent', 'sweep'] as PolicyName[]) {
        for (let runIndex = 0; runIndex < 2; runIndex++) {
          parts.push(runFingerprint(simulateRun({ classId, corruption, policy, runIndex, baseSeed, maxRounds })));
        }
      }
    }
  }
  return fnv1a(parts.join('\n'));
}

function assertDeterminism(maxRounds: number): void {
  const first = determinismBattery(1000, maxRounds);
  const second = determinismBattery(1000, maxRounds);
  if (first !== second) {
    console.error('');
    console.error('!!! DETERMINISM CHECK FAILED !!!');
    console.error(`  seed 1000 pass A hash = ${first}`);
    console.error(`  seed 1000 pass B hash = ${second}`);
    console.error('  The simulator (or the engine) is reading a non-seeded source of randomness.');
    process.exit(1);
  }
  console.log(`Determinism self-check OK (seed 1000 battery hash = ${first}).`);
}

// ============================================================================
// 8. Main
// ============================================================================

function verboseLine(r: RunResult): string {
  const head = `[${pad(r.classId, 16)} c${r.corruption} ${pad(r.policy, 7)} #${padL(r.runIndex, 3)}]`;
  const tail = ` alert=${r.highestAlert} flags{${flagSummary(r.flags)}} forge=${r.enchantsBought}e/${r.transformsBought}t/${r.weaponsBought}w`;
  if (r.outcome === 'WIN') {
    return `${head} WIN      depth=18 lvl=${r.level} deck=${r.deckSize} hp=${r.hp}/${r.maxHp} cred=${r.credits} fights=${r.fights.length} turns=${r.totalTurns}${tail}`;
  }
  const tag = r.outcome === 'CENSORED' ? 'CENSORED' : 'DEATH   ';
  return `${head} ${tag} at S${r.sector}F${r.floor} (${r.killerEncounterId ?? '-'} ${r.killerTier ?? '-'}) depth=${r.depth} lvl=${r.level} deck=${r.deckSize} fights=${r.fights.length}${tail}`;
}

function main(): void {
  const opts = parseArgs(process.argv.slice(2));

  console.log(`VOIDCASTER v4 simulator — historia ${opts.story}, laboratorio ${opts.meta}, subclase ${opts.subclass}`);
  console.log(
    `  runs/cell=${opts.runs}  classes=${opts.classes.join(',')}  corruption=${opts.corruptions.join(',')}  ` +
      `policies=${opts.policies.join(',')}  seed=${opts.seed}  maxRounds=${opts.maxRounds}`
  );
  const cellCount = opts.classes.length * opts.corruptions.length * opts.policies.length;
  console.log(`  ${cellCount} cells x ${opts.runs} runs = ${cellCount * opts.runs} runs`);

  // Tuning aid: `--hostility 1:1.2/1.3,2:1.3/1.4/1.6/1.7` tries other sector numbers (attack/health, then the boss's) without editing data.
  for (const part of opts.hostility.split(',').filter(Boolean)) {
    const [sector, attack, health, bossAttack, bossHealth] = part.split(/[:/]/).map(Number);
    HOSTILITY[sector] = { attack, health, ...(bossHealth && { boss: { attack: bossAttack, health: bossHealth } }) };
  }
  if (opts.selfCheck) assertDeterminism(opts.maxRounds);
  traceBudget = opts.trace;

  const started = Date.now();
  const cells: CellSummary[] = [];
  const allRuns: RunResult[] = [];

  for (const classId of opts.classes) {
    for (const corruption of opts.corruptions) {
      const subs = opts.subclass === 'all' ? [null, ...subclassesOf(classId).map(x => x.id)] : opts.subclass === 'both' ? subclassesOf(classId).map(x => x.id) : [subclassesOf(classId).find(x => x.id === opts.subclass)?.id ?? null];
      for (const policy of opts.policies) for (const deck of opts.decks) for (const subclass of subs) {
        if (deck && !archetypesFor(classId).some(a => a.id === deck)) continue;
        const runs: RunResult[] = [];
        for (let runIndex = 0; runIndex < opts.runs; runIndex++) {
          const r = simulateRun({
            pacts: opts.pacts,
            pactMode: opts.pactMode,
            buildAware: opts.buildAware,
            classId,
            corruption,
            policy,
            runIndex,
            baseSeed: opts.seed,
            maxRounds: opts.maxRounds,
            deck,
            bot: opts.bot,
            lab: opts.meta,
            story: opts.story,
            subclass,
            draft: opts.draft
          });
          runs.push(r);
          if (opts.verbose) console.log(verboseLine(r));
        }
        allRuns.push(...runs);
        cells.push(summarise(classId, corruption, policy, runs));
      }
    }
  }

  const elapsed = (Date.now() - started) / 1000;

  printTable(cells);
  printTierTotals(allRuns);
  printBossLethality(allRuns);
  printEncounterLethality(allRuns);
  printStorySummary(cells);
  printKillers(cells);

  const overallWins = allRuns.filter(r => r.outcome === 'WIN').length;
  const overallCi = wilson(overallWins, allRuns.length);
  console.log('');
  console.log(
    `OVERALL: ${overallWins}/${allRuns.length} wins = ${pct(overallWins / allRuns.length)} ` +
      `[${pct(overallCi.low)} .. ${pct(overallCi.high)}]   censored=${allRuns.filter(r => r.outcome === 'CENSORED').length}   ` +
      `elapsed=${elapsed.toFixed(1)}s`
  );

  if (opts.json) {
    const payload = {
      generatedAt: new Date().toISOString(),
      options: {
        pacts: opts.pacts,
        pactMode: opts.pactMode,
        buildAware: opts.buildAware,
        runs: opts.runs,
        classes: opts.classes,
        corruptions: opts.corruptions,
        policies: opts.policies,
        seed: opts.seed,
        maxRounds: opts.maxRounds
      },
      cells,
      runs: allRuns
    };
    const target = path.resolve(opts.json);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(payload, null, opts.decks[0] ? 0 : 2), 'utf8');
    console.log(`JSON written to ${target}`);
  }
}

if (!process.env.VOIDCASTER_CAMPAIGN) main();
