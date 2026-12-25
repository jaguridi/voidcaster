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

import { CORRUPTION_EXTRA_FIGHT_LEVEL } from './corruption';
import { EncounterDefinition, Sector, SectorNode, StoryFlags } from '../types/game';
import { Rng } from '../engine/rng';
import { getEncountersForSector, resolveEncounterVariant } from './encounters';
import { STORY_EVENTS } from './events';
import { pickChainEventId } from './story';
import { isPrologue, PROLOGUE_FLOORS, PROLOGUE_SECTOR_ID } from './prologue';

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

/** Sectors of the expansions. `SECTORS` stays the original run; `sectorById` knows them all. */
export const EXPANSION_SECTORS: Sector[] = [
  {
    id: 11,
    name: 'La Fosa I: Estación Batial',
    subtitle: 'Leteo — Bajo Once Kilómetros de Hielo',
    description: 'La estación desde la que se tendió el cable. Las luces siguen encendidas y el agua, en los pasillos, a la altura de la cintura. Alguien corta los arneses de quienes intentan bajar.',
    bossId: 'DIVE_MASTER',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 12,
    name: 'La Fosa II: El Fondo',
    subtitle: 'Leteo — Cota Once Mil',
    description: 'No hay suelo: hay sedimento, huesos y luces que no son de nadie. El cable sigue bajando. Algo, al otro extremo, respira cuando tú respiras.',
    bossId: 'THE_LISTENER',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 21,
    name: 'Turno de Guardia I: Las Tres y Catorce',
    subtitle: 'Carguero Tártaro — Nueve Años Antes',
    description: 'La estación llena de gente, de ruido y de olor a pan. Todos te saludan como si te hubieran visto ayer. La alarma empieza a sonar antes de que haya motivo.',
    bossId: 'THE_ALARM',
    currentFloor: 1,
    totalFloors: 6
  },
  {
    id: 22,
    name: 'Turno de Guardia II: La Hora Cero',
    subtitle: 'Carguero Tártaro — Durante el Accidente',
    description: 'El instante del accidente, detenido y ocupado. Los que huyen corren hacia dentro. En el Muelle 7 espera alguien que llegó antes que tú.',
    bossId: 'FIRST_TRAVELER',
    currentFloor: 1,
    totalFloors: 6
  }
];

/** The three stops before the first sector. Kept out of SECTORS: a run has three sectors. */
export const PROLOGUE_SECTOR: Sector = {
  id: PROLOGUE_SECTOR_ID,
  name: 'Muelle 7',
  subtitle: 'Prólogo',
  description: 'El único muelle del carguero Tártaro que todavía responde.',
  bossId: '',
  currentFloor: 1,
  totalFloors: PROLOGUE_FLOORS
};
export const sectorById = (id: number): Sector =>
  isPrologue(id) ? PROLOGUE_SECTOR : [...SECTORS, ...EXPANSION_SECTORS].find(s => s.id === id) ?? SECTORS[0];
/** Its name without the 'Sector I:' in front, for running text. */
export const sectorPlace = (id: number): string => sectorById(id).name.replace(/^[^:]+: /, '');

/** The prologue is a lesson: its fights and its scene cannot be skipped one by one. */
export const canLeaveFloor = (sectorId: number, nodes: SectorNode[]): boolean =>
  isPrologue(sectorId) ? nodes.every(n => n.isCompleted || n.type === 'REST') : nodes.some(n => n.isCompleted);

// ----------------------------------------------------------------------------
// Event pools
// ----------------------------------------------------------------------------

/**
 * Ordinary events per sector and floor slot (floors 2, 3 and 4). The slots are
 * disjoint, so a sector never repeats a scene within a run while the seed still
 * decides which one lands. `DERELICT_AI_CORE` opens the Echo-4 chain and only
 * exists in sector 1: it must not be offered again once the choice is made.
 */
const SECTOR_EVENT_SLOTS: Record<number, [string[], string[], string[]]> = {
  1: [
    ['DERELICT_AI_CORE', 'HYDROPONIC_GARDEN'],
    ['CRYO_SLEEPERS', 'ABANDONED_MED_BAY', 'QUANTUM_ANOMALY'],
    ['SEALED_CONTAINER', 'CYBER_BLACK_MARKET', 'CYBER_DOC']
  ],
  2: [
    ['FIGHT_PIT', 'CYBER_DOC'],
    ['GHOST_TRAIN', 'CYBER_BLACK_MARKET'],
    ['CABLE_SHRINE', 'ABANDONED_MED_BAY']
  ],
  3: [
    ['MIRROR_SHIP', 'QUANTUM_ANOMALY'],
    ['BLIND_OBSERVATORY', 'ABANDONED_MED_BAY'],
    ['TIME_WELL', 'CYBER_BLACK_MARKET']
  ],
  11: [
    ['FLOODED_MESS', 'LISTENING_BOOTH'],
    ['DECOMPRESSION_CHAMBER', 'CYBER_BLACK_MARKET'],
    ['RETURNED_DIVER', 'ABANDONED_MED_BAY']
  ],
  12: [
    ['WHALE_FALL', 'LOST_SUBMARINE'],
    ['THE_MICROPHONE'],
    ['LIGHT_NEST', 'QUANTUM_ANOMALY']
  ],
  21: [
    ['CANTEEN_COFFEE', 'ARRIVAL_LOG'],
    ['CARD_GAME', 'CYBER_DOC'],
    ['NIGHT_WARD', 'ABANDONED_MED_BAY']
  ],
  22: [
    ['SAME_CORRIDOR', 'YOUR_LOCKER'],
    ['DOCK_CONTROL_BEFORE'],
    ['FROZEN_BLAST', 'CYBER_BLACK_MARKET']
  ]
};

/** Every ordinary event of a sector, in slot order (used by the validator). */
export function eventSlots(sectorId: number): string[][] {
  return (SECTOR_EVENT_SLOTS[sectorId] ?? SECTOR_EVENT_SLOTS[1]).map(slot => [...slot]);
}

function pickEventId(sectorId: number, floor: number, rng: Rng): string {
  const slots = SECTOR_EVENT_SLOTS[sectorId] ?? SECTOR_EVENT_SLOTS[1];
  return rng.pick(slots[Math.max(0, floor - 2) % 3]);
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

/**
 * The sector boss: seeded between the alternatives, then swapped for its story
 * variant when the flags call for it. While Echo-4 is hosted, sectors 2 and 3
 * always keep the boss her story is about, so the choice she offers can matter.
 */
function drawBossEncounter(sectorId: number, rng: Rng, flags: StoryFlags): EncounterDefinition {
  const pool = getEncountersForSector(sectorId, 'BOSS');
  const story = sectorId > 1 && (flags.echo === 'hosted' || flags.malakorHacked === true || flags.singularityMapped === true);
  const base = story || pool.length < 2 ? pool[0] : rng.pick(pool);
  return resolveEncounterVariant(base.id, flags);
}

// ----------------------------------------------------------------------------
// Floor generation
// ----------------------------------------------------------------------------

function prologueNodes(floor: number): SectorNode[] {
  const fight = (slug: string) => getEncountersForSector(PROLOGUE_SECTOR_ID, 'NORMAL').find(e => e.id === slug)!;
  if (floor <= 1) return [combatNode(PROLOGUE_SECTOR_ID, 1, 'loader', fight('s0_n_loader'), 'COMBAT')];
  if (floor === 2) return [
    { ...restNode(PROLOGUE_SECTOR_ID, 2, 'bunk'), name: 'Camastro del Turno de Noche', description: 'Recupera vida o calibra una carta. La manta aún está tibia.' },
    combatNode(PROLOGUE_SECTOR_ID, 2, 'airlock', fight('s0_n_airlock'), 'COMBAT')
  ];
  return [eventNode(PROLOGUE_SECTOR_ID, PROLOGUE_FLOORS, 'booth', 'DOCK_CONTROL')];
}

const MERCHANT_ON_FLOOR_2_CHANCE = 0.3;
const REST_ON_FLOOR_3_CHANCE = 0.25;

export function generateFloorChoices(
  sectorId: number,
  floor: number,
  rng: Rng,
  corruptionLevel: number = 0,
  flags: StoryFlags = {}
): SectorNode[] {
  if (isPrologue(sectorId)) return prologueNodes(floor);

  if (floor >= 6) {
    return [combatNode(sectorId, floor, 'boss', drawBossEncounter(sectorId, rng, flags), 'BOSS')];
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
  const count = corruptionLevel >= CORRUPTION_EXTRA_FIGHT_LEVEL ? 3 : 2;
  const encounters = drawNormalEncounters(sectorId, floor, count, rng);
  const slugs = ['combat_a', 'combat_b', 'combat_c'];
  return encounters.map((encounter, index) =>
    combatNode(sectorId, floor, slugs[index] ?? `combat_${index}`, encounter, 'COMBAT')
  );
}
