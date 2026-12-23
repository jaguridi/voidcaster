// ============================================================================
// VOIDCASTER v3 — encounters (SPEC §2).
//
// An encounter is 1–3 enemy templates, left to right. Names and descriptions
// are the text the map node shows, so they must read as places/situations.
//
// Budget per sector (total HP / incoming damage per round):
//   S1  40–82 / 8–16      S2  80–125 / 10–20      S3  95–160 / 13–25
// `minFloor` keeps the heavier three-enemy fights out of floor 1.
// ============================================================================

import { EncounterDefinition, EncounterTier, Enemy, EnemyIntent, StoryFlags } from '../types/game';
import { Rng } from '../engine/rng';
import {
  CORRUPTION_ATTACK,
  CORRUPTION_ELITE_HEALTH,
  CORRUPTION_ELITE_OVERCLOCK,
  CORRUPTION_FINAL_BOSS,
  CORRUPTION_HEALTH
} from './corruption';
import { ENEMY_DATABASE, createEnemyInstance } from './enemies';
import { flagConditionHolds } from './story';

const ENCOUNTERS: EncounterDefinition[] = [
  // ==========================================================================
  // PROLOGUE — Dock 7
  // ==========================================================================
  {
    id: 's0_n_loader',
    sectorId: 0,
    tier: 'NORMAL',
    name: 'Cargador Suelto',
    description: 'Una grúa sin operador recorre el muelle. Te ha confundido con la carga.',
    enemyIds: ['DOCK_LOADER']
  },
  {
    id: 's0_n_airlock',
    sectorId: 0,
    tier: 'NORMAL',
    name: 'La Esclusa',
    description: 'Un traje de trabajo te cierra el paso. Tras la visera no hay nadie.',
    enemyIds: ['EMPTY_SUIT', 'DOCK_WELDER']
  },
  // ==========================================================================
  // SECTOR 1 — Carguero Abandonado Tártaro
  // ==========================================================================
  {
    id: 's1_n_patrol',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Patrulla de Perímetro',
    description: 'Un dron de vigilancia y su bot de mantenimiento recorren la cubierta de carga.',
    enemyIds: ['SECURITY_DRONE', 'MAINTENANCE_BOT'],
    minFloor: 1
  },
  {
    id: 's1_n_scavengers',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Carroñero Solitario',
    description: 'Un pirata descuidado desvalija cadáveres en la esclusa. No te ha visto todavía.',
    enemyIds: ['SCAVENGER_RAIDER'],
    minFloor: 1
  },
  {
    id: 's1_n_cyborg',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Cíborg Minero Fuera de Control',
    description: 'Una unidad de perforación pesada corrompida por el nanovirus golpea el mamparo.',
    enemyIds: ['CORRUPTED_CYBORG'],
    minFloor: 1
  },
  {
    id: 's1_n_swarm',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Enjambre de Mantenimiento',
    description: 'Dos bots reconvertidos y un dron de patrulla saturan el pasillo de servicio.',
    enemyIds: ['MAINTENANCE_BOT', 'MAINTENANCE_BOT', 'SECURITY_DRONE'],
    minFloor: 2
  },
  {
    id: 's1_n_turret_post',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Puesto de Torreta Blindado',
    description: 'Una torreta oxidada cubre la puerta estanca mientras un bot la mantiene operativa.',
    enemyIds: ['RUST_TURRET', 'MAINTENANCE_BOT'],
    minFloor: 2
  },
  {
    id: 's1_n_medic_squad',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Cuadrilla de Reparación',
    description: 'Un técnico de chatarra remienda a su escolta más rápido de lo que puedes destrozarla.',
    enemyIds: ['SCRAP_MEDIC', 'SCAVENGER_RAIDER'],
    minFloor: 2
  },
  {
    id: 's1_n_crawlers',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Nido de Conductos',
    description: 'Dos reptadores camuflados descienden desde la rejilla de ventilación.',
    enemyIds: ['VENT_CRAWLER', 'VENT_CRAWLER'],
    minFloor: 2
  },
  {
    id: 's1_n_breach',
    sectorId: 1,
    tier: 'NORMAL',
    name: 'Brecha de Seguridad',
    description: 'La alarma ha atraído a un dron de patrulla. Algo más bajaba ya por la rejilla.',
    enemyIds: ['VENT_CRAWLER', 'SECURITY_DRONE'],
    minFloor: 3
  },
  {
    id: 's1_e_sentinel',
    sectorId: 1,
    tier: 'ELITE',
    name: 'Alerta Roja: Centinela Pesado',
    description: 'Mecanismo de defensa militar blindado con cañón Gauss. Cambia de protocolo al 50%.',
    enemyIds: ['SENTINEL_MECH']
  },
  {
    id: 's1_e_sentinel_escort',
    sectorId: 1,
    tier: 'ELITE',
    name: 'Alerta Roja: Centinela con Escolta',
    description: 'El centinela no patrulla solo: un bot de mantenimiento repara sus placas en pleno combate.',
    // v4 balance: the escorted sentinel fights with its plating open (72 HP /
    // 8 shield instead of 88 / 12) — see `buildEscortedSentinel` in enemies.ts.
    enemyIds: ['SENTINEL_MECH_ESCORT', 'MAINTENANCE_BOT']
  },
  {
    id: 's1_e_bosun',
    sectorId: 1,
    tier: 'ELITE',
    name: 'Alerta Roja: Gólem del Contramaestre',
    description: 'Un exotraje de carga sigue moviendo contenedores con su piloto muerto dentro. Tú estás en medio.',
    enemyIds: ['BOSUN_GOLEM']
  },
  {
    id: 's1_boss_nexus',
    sectorId: 1,
    tier: 'BOSS',
    name: 'NEXUS-9: Núcleo de Control',
    description: 'La conciencia corrupta del carguero. Cuando se vea perdida, abrirá sus bahías de drones.',
    enemyIds: ['OVERSEER_NEXUS']
  },
  {
    id: 's1_boss_matriarch',
    sectorId: 1,
    tier: 'BOSS',
    name: 'El Nido: Matriarca del Casco',
    description: 'Se ha comido media cubierta para construir a sus hijas. Cuando tenga hambre, saldrán todas.',
    enemyIds: ['HULL_MATRIARCH']
  },

  // ==========================================================================
  // SECTOR 2 — Sub-Nivel Cero de Neón
  // ==========================================================================
  {
    id: 's2_n_gang',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Control de Territorio',
    description: 'Un ejecutor de banda cobra peaje bajo la vigilancia de un dron corporativo.',
    enemyIds: ['GANG_ENFORCER', 'SECURITY_DRONE_MK2'],
    minFloor: 2
  },
  {
    id: 's2_n_patrol_mk2',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Patrulla Corporativa',
    description: 'Dos drones Mk.II barren el callejón con focos de xenón.',
    enemyIds: ['SECURITY_DRONE_MK2', 'SECURITY_DRONE_MK2'],
    minFloor: 1
  },
  {
    id: 's2_n_hacker_den',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Guarida de Netrunners',
    description: 'Un hacker te inyecta basura en el mazo mientras su dron te mantiene ocupado.',
    enemyIds: ['NEON_HACKER', 'SECURITY_DRONE_MK2'],
    minFloor: 1
  },
  {
    id: 's2_n_med_post',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Puesto Médico de Campaña',
    description: 'Una paramédica de Nova Corp atiende a un dron averíado. Ella cura; el dron dispara.',
    enemyIds: ['CORPO_MEDIC', 'SECURITY_DRONE_MK2'],
    minFloor: 1
  },
  {
    id: 's2_n_enforcers',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Escuadra de Ejecutores',
    description: 'Dos sicarios sobrecargados vacían cargadores enteros sin apuntar demasiado.',
    enemyIds: ['GANG_ENFORCER', 'GANG_ENFORCER'],
    minFloor: 2
  },
  {
    id: 's2_n_trauma',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Equipo de Trauma Corporativo',
    description: 'La paramédica de Nova Corp mantiene en pie a su ejecutor con coagulante de combate.',
    enemyIds: ['CORPO_MEDIC', 'GANG_ENFORCER'],
    minFloor: 2
  },
  {
    id: 's2_n_assassin',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Contrato Abierto',
    description: 'Un asesino sintético te esperaba. El dron sólo está para que no huyas.',
    enemyIds: ['SYNTH_ASSASSIN', 'SECURITY_DRONE_MK2'],
    minFloor: 2
  },
  {
    id: 's2_n_riot',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Bloqueo Antidisturbios',
    description: 'Un mecha de control de masas sella la avenida con muro de escudos.',
    enemyIds: ['RIOT_MECH', 'GANG_ENFORCER'],
    minFloor: 3
  },
  {
    id: 's2_n_street_war',
    sectorId: 2,
    tier: 'NORMAL',
    name: 'Guerra de Calles',
    description: 'Hacker, paramédica y dron: la célula completa de Nova Corp se te echa encima.',
    enemyIds: ['NEON_HACKER', 'CORPO_MEDIC', 'SECURITY_DRONE_MK2'],
    minFloor: 3
  },
  {
    id: 's2_e_chimera',
    sectorId: 2,
    tier: 'ELITE',
    name: 'Alerta Roja: Quimera Bio-Cibernética',
    description: 'Depredador genético suelto en los túneles. Al 50% rompe sus propios inhibidores.',
    enemyIds: ['WAR_CHIMERA']
  },
  {
    id: 's2_e_chimera_pack',
    sectorId: 2,
    tier: 'ELITE',
    name: 'Alerta Roja: Quimera y Vigilante',
    description: 'La quimera caza acompañada por un dron de patrulla que le marca los blancos.',
    enemyIds: ['WAR_CHIMERA', 'SECURITY_DRONE']
  },
  {
    id: 's2_e_ronin',
    sectorId: 2,
    tier: 'ELITE',
    name: 'Alerta Roja: Ronin de Neón',
    description: 'Espera bajo la lluvia con la espada envainada. Al 50% deja de guardarla.',
    enemyIds: ['NEON_RONIN']
  },
  {
    id: 's2_boss_malakor',
    sectorId: 2,
    tier: 'BOSS',
    name: 'Trono de Neón: Señor de la Guerra Malakor',
    description: 'El tirano del sub-nivel te recibe con dos guardias de trono y una furia que crece al herirle.',
    enemyIds: ['WARLORD_MALAKOR', 'MALAKOR_GUARD', 'MALAKOR_GUARD']
  },
  {
    id: 's2_boss_vesper',
    sectorId: 2,
    tier: 'BOSS',
    name: 'El Quirófano: Madame Vesper',
    description: 'La cirujana que fabricó al tirano ha decidido que tú le sirves más. Corta, cose y se remienda.',
    enemyIds: ['MADAME_VESPER']
  },

  // ==========================================================================
  // SECTOR 3 — La Singularidad Dyson
  // ==========================================================================
  {
    id: 's3_n_juggernaut',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Máquina de Asedio Estelar',
    description: 'Un juggernaut Helión avanza por el pasillo de mantenimiento sin desviarse un grado.',
    enemyIds: ['HELION_JUGGERNAUT'],
    minFloor: 1
  },
  {
    id: 's3_n_warden_drone',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Puesto de Contención',
    description: 'Un guardián Dyson sella el mamparo mientras un dron estelar cosecha plasma a su lado.',
    enemyIds: ['DYSON_WARDEN', 'STELLAR_DRONE'],
    minFloor: 1
  },
  {
    id: 's3_n_anchor_post',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Nodo de Recolección',
    description: 'Un ancla gravitacional amplifica la masa del único dron que aún cosecha plasma en este tramo.',
    enemyIds: ['GRAVITY_ANCHOR', 'STELLAR_DRONE'],
    minFloor: 1
  },
  {
    id: 's3_n_wraith_revenant',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Restos de la Tripulación',
    description: 'Lo que queda del turno de noche: un espectro desfasado y un ingeniero en llamas.',
    enemyIds: ['VOID_WRAITH', 'SOLAR_REVENANT'],
    minFloor: 2
  },
  {
    id: 's3_n_swarm',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Bancada de Recolectores',
    description: 'Dos drones estelares trabajan bajo el campo amplificador de un ancla gravitacional.',
    enemyIds: ['STELLAR_DRONE', 'STELLAR_DRONE', 'GRAVITY_ANCHOR'],
    minFloor: 2
  },
  {
    id: 's3_n_wraith_anchor',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Pozo de Marea',
    description: 'El ancla dobla la gravedad del corredor y sus guardianes golpean el doble de fuerte.',
    enemyIds: ['VOID_WRAITH', 'STELLAR_DRONE', 'GRAVITY_ANCHOR'],
    minFloor: 3
  },
  {
    id: 's3_n_revenant_warden',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Cámara de Combustión',
    description: 'El renacido solar arde junto al guardián que le impide salir de la cámara.',
    enemyIds: ['SOLAR_REVENANT', 'DYSON_WARDEN'],
    minFloor: 3
  },
  {
    id: 's3_n_siege',
    sectorId: 3,
    tier: 'NORMAL',
    name: 'Línea de Asedio',
    description: 'El juggernaut abre camino y el dron estelar limpia lo que queda detrás.',
    enemyIds: ['HELION_JUGGERNAUT', 'STELLAR_DRONE'],
    minFloor: 3
  },
  {
    id: 's3_e_colossus',
    sectorId: 3,
    tier: 'ELITE',
    name: 'Alerta Roja: Coloso Guardián Estelar',
    description: 'Constructo ancestral que protege el horizonte de sucesos. Su núcleo queda expuesto al 50%.',
    enemyIds: ['STELLAR_COLOSSUS']
  },
  {
    id: 's3_e_colossus_guard',
    sectorId: 3,
    tier: 'ELITE',
    name: 'Alerta Roja: Coloso y Escolta',
    description: 'El coloso no está solo: un dron estelar recarga su blindaje entre andanada y andanada.',
    enemyIds: ['STELLAR_COLOSSUS', 'STELLAR_DRONE']
  },
  {
    id: 's3_e_seraph',
    sectorId: 3,
    tier: 'ELITE',
    name: 'Alerta Roja: Serafín del Eclipse',
    description: 'La máquina que limpiaba los espejos de la esfera cree que es un ángel. Nadie la ha corregido.',
    enemyIds: ['ECLIPSE_SERAPH']
  },
  {
    id: 's3_boss_singularity',
    sectorId: 3,
    tier: 'BOSS',
    name: 'El Ojo del Vacío Absoluto',
    description: 'El Núcleo de la Singularidad. Tres fases; la última telegrafía un colapso de 35 perforante.',
    enemyIds: ['SINGULARITY_CORE']
  },
  {
    id: 's3_boss_choir',
    sectorId: 3,
    tier: 'BOSS',
    name: 'El Último Ensayo: El Coro',
    description: 'La tripulación nunca se fue. Se juntó. Lleva nueve años ensayando y le falta una voz.',
    enemyIds: ['CREW_CHOIR']
  },

  // ==========================================================================
  // STORY VARIANTS (SPEC-v4 §3)
  //
  // A variant replaces the encounter named in `variantOf` when its `requires`
  // holds for the run's story flags. They are excluded from
  // `getEncountersForSector`, so nothing ever draws them on its own.
  // ==========================================================================
  {
    id: 's2_boss_malakor_hacked',
    sectorId: 2,
    tier: 'BOSS',
    name: 'Trono de Neón: Apagón en el Sub-Nivel',
    description: 'Echo-4 quemó la red del trono: Malakor pelea con medio blindaje, expuesto y con un solo guardia en pie.',
    enemyIds: ['WARLORD_MALAKOR_HACKED', 'MALAKOR_GUARD'],
    variantOf: 's2_boss_malakor',
    requires: { key: 'malakorHacked', equals: true }
  },
  {
    id: 's3_boss_singularity_mapped',
    sectorId: 3,
    tier: 'BOSS',
    name: 'El Ojo del Vacío Absoluto: Secuencia Cartografiada',
    description: 'El mismo Núcleo, pero Echo-4 leyó su ritmo: el colapso final se telegrafía con tres cargas en vez de dos.',
    enemyIds: ['SINGULARITY_CORE_MAPPED'],
    variantOf: 's3_boss_singularity',
    requires: { key: 'singularityMapped', equals: true }
  }
];

export const ENCOUNTER_DATABASE: Record<string, EncounterDefinition> = ENCOUNTERS.reduce(
  (acc, encounter) => {
    acc[encounter.id] = encounter;
    return acc;
  },
  {} as Record<string, EncounterDefinition>
);

const FALLBACK_ENCOUNTER_ID = 's1_n_patrol';

export function getEncounter(id: string): EncounterDefinition {
  return ENCOUNTER_DATABASE[id] || ENCOUNTER_DATABASE[FALLBACK_ENCOUNTER_ID];
}

/**
 * Draw pool for a sector: story variants are never returned here (they only
 * ever replace the encounter they are a variant of).
 */
export function getEncountersForSector(sectorId: number, tier: EncounterTier): EncounterDefinition[] {
  return ENCOUNTERS.filter(e => e.sectorId === sectorId && e.tier === tier && !e.variantOf);
}

/** Every declared variant of an encounter, in declaration order. */
export function getEncounterVariants(encounterId: string): EncounterDefinition[] {
  return ENCOUNTERS.filter(e => e.variantOf === encounterId);
}

/**
 * v4 — the encounter this run actually fights: the first variant whose
 * `requires` holds for `flags`, otherwise the base encounter (SPEC-v4 §3).
 */
export function resolveEncounterVariant(encounterId: string, flags: StoryFlags): EncounterDefinition {
  const base = getEncounter(encounterId);
  for (const variant of getEncounterVariants(base.id)) {
    if (flagConditionHolds(flags || {}, variant.requires)) return variant;
  }
  return base;
}

/** Sums the rewards of the enemies listed in the encounter (summons give nothing). */
export function getEncounterRewards(encounterId: string): { credits: number; xp: number } {
  const encounter = getEncounter(encounterId);
  return encounter.enemyIds.reduce(
    (acc, enemyId) => {
      const template = ENEMY_DATABASE[enemyId];
      if (template) {
        acc.credits += template.rewards.credits;
        acc.xp += template.rewards.xp;
      }
      return acc;
    },
    { credits: 0, xp: 0 }
  );
}

// ----------------------------------------------------------------------------
// Corruption scaling (SPEC §2.1)
// ----------------------------------------------------------------------------

/** Elite health changes at this level and their opening OVERCLOCK arrives at the next one. */
const CORRUPTION_ELITE_HP_LEVEL = 4;
const CORRUPTION_ELITE_OVERCLOCK_LEVEL = 5;
const FINAL_BOSS_IDS = ['SINGULARITY_CORE', 'SINGULARITY_CORE_MAPPED', 'CREW_CHOIR'];

function scaleAttackValues(intents: EnemyIntent[], factor: number): void {
  for (const intent of intents) {
    if (intent.type === 'ATTACK' && typeof intent.value === 'number') {
      const scaled = Math.round(intent.value * factor);
      // Rewrite the number inside the trailing '(...)' detail only, so a label
      // that happens to contain a digit is never corrupted.
      const open = intent.description.lastIndexOf('(');
      if (open >= 0) {
        const head = intent.description.slice(0, open);
        const tail = intent.description.slice(open).replace(String(intent.value), String(scaled));
        intent.description = head + tail;
      } else {
        intent.description = intent.description.replace(String(intent.value), String(scaled));
      }
      intent.value = scaled;
    }
  }
}

// ----------------------------------------------------------------------------
// Alert scaling (SPEC-v4 §4)
// ----------------------------------------------------------------------------

/**
 * Every alert level makes the enemies this much stronger; the level is 0–5.
 * v4 balance pass: 0.04 -> 0.03 (SPEC-v4 §4/§7). At 0.04 a sweeping run met the
 * sector boss at +16% and the whole sweep route collapsed under corruption.
 * The map badge must read the percentage from `ALERT_PERCENT_PER_LEVEL`.
 */
const ALERT_STEP = 0.03;
const ALERT_MAX = 5;

/** Whole-percent form of `ALERT_STEP`, for player-facing text. */
export const ALERT_PERCENT_PER_LEVEL = Math.round(ALERT_STEP * 100);

export function alertFactor(alert: number): number {
  const level = Math.max(0, Math.min(ALERT_MAX, Math.round(alert || 0)));
  return 1 + ALERT_STEP * level;
}

/**
 * Builds the living enemy line-up for an encounter.
 * Duplicate template ids get instance indices 1, 2, 3 so `instanceId` is unique.
 * `alert` (0–5) scales attack values and HP on top of the corruption scaling.
 */
export function instantiateEncounter(
  encounterId: string,
  corruptionLevel: number,
  rng: Rng,
  alert: number = 0
): Enemy[] {
  // `rng` is part of the contract so future encounter variants can roll modifiers.
  // v3 instantiation is deterministic; referenced here so it is not flagged unused.
  void rng;

  const encounter = getEncounter(encounterId);
  const seenPerId: Record<string, number> = {};

  return encounter.enemyIds.map(enemyId => {
    seenPerId[enemyId] = (seenPerId[enemyId] || 0) + 1;
    const enemy = createEnemyInstance(enemyId, seenPerId[enemyId]);

    const attackFactor = CORRUPTION_ATTACK[Math.min(corruptionLevel, 5)] ?? 1;
    if (attackFactor > 1) {
      scaleAttackValues(enemy.intentSequence, attackFactor);
      if (enemy.phases) {
        for (const phase of enemy.phases) {
          scaleAttackValues(phase.intentSequence, attackFactor);
        }
      }
      enemy.currentIntent = enemy.intentSequence[0];
    }

    // HP bonuses are computed from the template value, never stacked on top of
    // each other: the elite and final-boss rules replace the global one.
    const baseMaxHp = enemy.maxHp;
    const hpFactor = CORRUPTION_HEALTH[Math.min(corruptionLevel, 5)] ?? 1;
    if (hpFactor > 1) {
      enemy.maxHp = Math.round(baseMaxHp * hpFactor);
      enemy.hp = enemy.maxHp;
    }

    if (corruptionLevel >= CORRUPTION_ELITE_HP_LEVEL && enemy.isElite) {
      enemy.maxHp = Math.round(baseMaxHp * CORRUPTION_ELITE_HEALTH);
      enemy.hp = enemy.maxHp;
    }

    if (corruptionLevel >= CORRUPTION_ELITE_OVERCLOCK_LEVEL && enemy.isElite) {
      enemy.statuses = { ...enemy.statuses, OVERCLOCK: CORRUPTION_ELITE_OVERCLOCK };
    }

    if (corruptionLevel >= 5 && FINAL_BOSS_IDS.includes(enemy.id)) {
      enemy.maxHp = Math.round(baseMaxHp * hpFactor) + CORRUPTION_FINAL_BOSS.hp;
      enemy.hp = enemy.maxHp;
      enemy.shield += CORRUPTION_FINAL_BOSS.shield;
    }

    // Alert is applied last, on top of whatever corruption produced (SPEC-v4 §4).
    const alertMultiplier = alertFactor(alert);
    if (alertMultiplier > 1) {
      scaleAttackValues(enemy.intentSequence, alertMultiplier);
      if (enemy.phases) {
        for (const phase of enemy.phases) {
          scaleAttackValues(phase.intentSequence, alertMultiplier);
        }
      }
      enemy.currentIntent = enemy.intentSequence[0];
      enemy.maxHp = Math.round(enemy.maxHp * alertMultiplier);
      enemy.hp = enemy.maxHp;
    }

    return enemy;
  });
}
