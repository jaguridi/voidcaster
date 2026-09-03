// ============================================================================
// VOIDCASTER v3 — sectors and seeded floor generation (SPEC §3).
//
// Floor layout
//   1  2 NORMAL combats (3 at corruption >= 2)
//   2  1 NORMAL combat + 1 EVENT (30% MERCHANT instead)
//   3  1 EVENT + 1 NORMAL combat (+ 25% a third REST node)
//   4  1 ELITE + 1 EVENT
//   5  REST + MERCHANT, exclusive group "F5" (taking one closes the other)
//   6  BOSS
//
// Everything is derived from the `rng` handed in by GameContext
// (`hashSeed(seed, sectorId, floor)`), so a seed always rebuilds the same map.
// ============================================================================

import { EncounterDefinition, Sector, SectorNode, StoryFlags } from '../types/game';
import { Rng } from '../engine/rng';
import { getEncountersForSector, resolveEncounterVariant } from './encounters';
import { STORY_EVENTS } from './events';
import { pickChainEventId } from './story';

export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'Sector I: Carguero Abandonado Tártaro',
    subtitle: 'Órbita Alta - Estación Derrelicta',
    description: 'Un antiguo supercarguero militar flotando a la deriva. La IA central NEXUS-9 ha perdido el control de sus protocolos defensivos.',
    bossId: 'OVERSEER_NEXUS',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 2,
    name: 'Sector II: Sub-Nivel Cero de Neón',
    subtitle: 'Los Bajos Fondos de la Metrópolis Nova',
    description: 'Calles inundadas de lluvia ácida y luces de xenón donde gobierna el Señor de la Guerra Malakor y sus sicarios mejorados.',
    bossId: 'WARLORD_MALAKOR',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 3,
    name: 'Sector III: La Singularidad Dyson',
    subtitle: 'Corazón del Reactor Estelar',
    description: 'El manto de contención de la esfera Dyson ha colapsado, abriendo un portal hacia el vacío primigenio del cosmos.',
    bossId: 'SINGULARITY_CORE',
    currentFloor: 1,
    totalFloors: 6
  }
];

// ----------------------------------------------------------------------------
// Event pools
// ----------------------------------------------------------------------------

/**
 * Sector-flavoured ordering of the story events. Floors 2, 3 and 4 each draw
 * from a disjoint slice of this list (index % 3), so a sector can never show
 * the same event twice in one run while the seed still varies which one lands.
 * `DERELICT_AI_CORE` is sector 1 only (v4): the Echo-4 decision opens the chain
 * and must not be offered again once the run has already made it.
 */
const SECTOR_EVENT_ORDER: Record<number, string[]> = {
  1: ['DERELICT_AI_CORE', 'ABANDONED_MED_BAY', 'CYBER_BLACK_MARKET', 'CYBER_DOC', 'QUANTUM_ANOMALY'],
  2: ['CYBER_DOC', 'CYBER_BLACK_MARKET', 'ABANDONED_MED_BAY', 'QUANTUM_ANOMALY'],
  3: ['QUANTUM_ANOMALY', 'ABANDONED_MED_BAY', 'CYBER_DOC', 'CYBER_BLACK_MARKET']
};

/**
 * Chain events (those with `requires`) are placed by `story.ts`, never drawn at
 * random, and an event with `sectorIds` only shows up in those sectors.
 */
function isRegularEvent(eventId: string, sectorId: number): boolean {
  const event = STORY_EVENTS[eventId];
  if (!event) return false;
  if (event.requires) return false;
  if (event.sectorIds && event.sectorIds.indexOf(sectorId) < 0) return false;
  return true;
}

function eventPool(sectorId: number): string[] {
  const ordered = SECTOR_EVENT_ORDER[sectorId] || SECTOR_EVENT_ORDER[1];
  const known = ordered.filter(id => isRegularEvent(id, sectorId));
  const extras = Object.keys(STORY_EVENTS).filter(
    id => isRegularEvent(id, sectorId) && known.indexOf(id) < 0
  );
  return [...known, ...extras];
}

function pickEventId(sectorId: number, floor: number, rng: Rng): string {
  const pool = eventPool(sectorId);
  const slot = Math.max(0, floor - 2) % 3;
  const bucket = pool.filter((_, index) => index % 3 === slot);
  return rng.pick(bucket.length > 0 ? bucket : pool);
}

/**
 * The event slot of floors 2–4: an eligible Echo-4 scene takes priority over
 * the ordinary pool (SPEC-v4 §3). The ordinary draw still happens so the rest
 * of the floor is generated from the same rng stream with or without a chain
 * event in play.
 */
function eventIdForSlot(sectorId: number, floor: number, rng: Rng, flags: StoryFlags): string {
  const regular = pickEventId(sectorId, floor, rng);
  const chain = floor >= 2 && floor <= 4 ? pickChainEventId(sectorId, flags) : null;
  return chain || regular;
}

// ----------------------------------------------------------------------------
// Node builders
// ----------------------------------------------------------------------------

function nodeId(sectorId: number, floor: number, slug: string): string {
  return `node_s${sectorId}_f${floor}_${slug}`;
}

function combatNode(
  sectorId: number,
  floor: number,
  slug: string,
  encounter: EncounterDefinition,
  type: 'COMBAT' | 'ELITE' | 'BOSS'
): SectorNode {
  return {
    id: nodeId(sectorId, floor, slug),
    floor,
    type,
    name: encounter.name,
    description: encounter.description,
    encounterId: encounter.id,
    enemyCount: encounter.enemyIds.length,
    isCompleted: false,
    isAvailable: true,
    isLocked: false,
    icon: type === 'BOSS' ? 'Skull' : type === 'ELITE' ? 'Flame' : 'Crosshair'
  };
}

function eventNode(sectorId: number, floor: number, slug: string, eventId: string): SectorNode {
  const event = STORY_EVENTS[eventId];
  return {
    id: nodeId(sectorId, floor, slug),
    floor,
    type: 'EVENT',
    name: event ? event.title : 'Señal Desconocida',
    description: event ? event.location : 'Una transmisión sin origen registrado.',
    eventId,
    isCompleted: false,
    isAvailable: true,
    isLocked: false,
    icon: 'Radio'
  };
}

function merchantNode(sectorId: number, floor: number, slug: string, exclusiveGroup?: string): SectorNode {
  return {
    id: nodeId(sectorId, floor, slug),
    floor,
    type: 'MERCHANT',
    name: 'Estación de Fabricación Clandestina',
    description: 'Compra implantes de grado militar, adquiere nuevas cartas o mejora tu mazo.',
    exclusiveGroup,
    isCompleted: false,
    isAvailable: true,
    isLocked: false,
    icon: 'ShoppingCart'
  };
}

function restNode(sectorId: number, floor: number, slug: string, exclusiveGroup?: string): SectorNode {
  return {
    id: nodeId(sectorId, floor, slug),
    floor,
    type: 'REST',
    name: 'Bahía de Crio-Recarga y Mantenimiento',
    description: 'Repara tu armazón (30% de tu HP máxima) o calibra una carta de tu mazo.',
    exclusiveGroup,
    isCompleted: false,
    isAvailable: true,
    isLocked: false,
    icon: 'BatteryCharging'
  };
}

// ----------------------------------------------------------------------------
// Encounter draws
// ----------------------------------------------------------------------------

function drawNormalEncounters(sectorId: number, floor: number, count: number, rng: Rng): EncounterDefinition[] {
  const all = getEncountersForSector(sectorId, 'NORMAL');
  const gated = all.filter(e => (e.minFloor ?? 1) <= floor);
  const pool = gated.length >= count ? gated : all;
  return rng.shuffle(pool).slice(0, count);
}

function drawEliteEncounter(sectorId: number, rng: Rng): EncounterDefinition {
  const pool = getEncountersForSector(sectorId, 'ELITE');
  return pool.length > 0 ? rng.pick(pool) : getEncountersForSector(1, 'ELITE')[0];
}

/** The sector boss, swapped for its story variant when the flags call for it. */
function drawBossEncounter(sectorId: number, flags: StoryFlags): EncounterDefinition {
  const pool = getEncountersForSector(sectorId, 'BOSS');
  const base = pool.length > 0 ? pool[0] : getEncountersForSector(1, 'BOSS')[0];
  return resolveEncounterVariant(base.id, flags);
}

// ----------------------------------------------------------------------------
// Floor generation
// ----------------------------------------------------------------------------

const MERCHANT_ON_FLOOR_2_CHANCE = 0.3;
const REST_ON_FLOOR_3_CHANCE = 0.25;
const EXTRA_COMBAT_CORRUPTION_LEVEL = 2;

export function generateFloorChoices(
  sectorId: number,
  floor: number,
  rng: Rng,
  corruptionLevel: number = 0,
  flags: StoryFlags = {}
): SectorNode[] {
  if (floor >= 6) {
    return [combatNode(sectorId, floor, 'boss', drawBossEncounter(sectorId, flags), 'BOSS')];
  }

  if (floor === 5) {
    return [
      restNode(sectorId, floor, 'rest', 'F5'),
      merchantNode(sectorId, floor, 'forge', 'F5')
    ];
  }

  if (floor === 4) {
    return [
      combatNode(sectorId, floor, 'elite', drawEliteEncounter(sectorId, rng), 'ELITE'),
      eventNode(sectorId, floor, 'event', eventIdForSlot(sectorId, floor, rng, flags))
    ];
  }

  if (floor === 3) {
    const [encounter] = drawNormalEncounters(sectorId, floor, 1, rng);
    const nodes: SectorNode[] = [
      eventNode(sectorId, floor, 'event', eventIdForSlot(sectorId, floor, rng, flags)),
      combatNode(sectorId, floor, 'combat', encounter, 'COMBAT')
    ];
    if (rng.chance(REST_ON_FLOOR_3_CHANCE)) {
      nodes.push(restNode(sectorId, floor, 'rest'));
    }
    return nodes;
  }

  if (floor === 2) {
    const [encounter] = drawNormalEncounters(sectorId, floor, 1, rng);
    const nodes: SectorNode[] = [combatNode(sectorId, floor, 'combat', encounter, 'COMBAT')];
    if (rng.chance(MERCHANT_ON_FLOOR_2_CHANCE)) {
      nodes.push(merchantNode(sectorId, floor, 'merchant'));
    } else {
      nodes.push(eventNode(sectorId, floor, 'event', eventIdForSlot(sectorId, floor, rng, flags)));
    }
    return nodes;
  }

  // Floor 1 — two (or three under corruption) different normal encounters.
  const count = corruptionLevel >= EXTRA_COMBAT_CORRUPTION_LEVEL ? 3 : 2;
  const encounters = drawNormalEncounters(sectorId, floor, count, rng);
  const slugs = ['combat_a', 'combat_b', 'combat_c'];
  return encounters.map((encounter, index) =>
    combatNode(sectorId, floor, slugs[index] ?? `combat_${index}`, encounter, 'COMBAT')
  );
}
