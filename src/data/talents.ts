// ============================================================================
// VOIDCASTER v3 — talents, XP and levels (SPEC §1.10 and §4.2).
//
// Every `effectId` below is a member of the TalentEffectId union in
// `types/game.ts` and is implemented by CombatEngine (or by GameContext for
// MAX_HP_UP). Descriptions state the exact numbers the engine applies.
// ============================================================================

import { ExpansionId, Talent } from '../types/game';
import { inPool } from './stories';
import { Rng } from '../engine/rng';

const TALENT_LIST: Talent[] = [
  // ==========================================================================
  // GENERIC (any class) — 9
  // ==========================================================================
  {
    id: 'STRUCTURAL_REINFORCEMENT',
    name: 'Refuerzo Estructural',
    description: 'Aumenta tu HP máxima en 10 y recuperas 10 de HP al elegirlo. Puede elegirse varias veces.',
    icon: 'Heart',
    effectId: 'MAX_HP_UP',
    value: 10,
    tier: 1,
    stackable: true
  },
  {
    id: 'RAPID_DEPLOY_PLATES',
    name: 'Placas de Despliegue Rápido',
    description: 'Comienzas cada combate con 8 de Escudo adicional.',
    icon: 'Shield',
    effectId: 'START_SHIELD',
    value: 8,
    tier: 1
  },
  {
    id: 'CANNON_CALIBRATION',
    name: 'Calibración de Cañón',
    description: 'Tu arma activa inflige +3 de daño (o genera +3 de Escudo si es defensiva).',
    icon: 'Crosshair',
    effectId: 'WEAPON_POWER_UP',
    value: 3,
    tier: 1
  },
  {
    id: 'HIGH_BANDWIDTH_LINK',
    name: 'Interfaz de Alto Ancho de Banda',
    description: 'Robas 1 carta adicional al inicio de cada turno.',
    icon: 'Layers',
    effectId: 'DRAW_UP',
    value: 1,
    tier: 2
  },
  {
    id: 'WEAPON_COOLANT',
    name: 'Refrigeración de Armamento',
    description: 'El enfriamiento de tu arma se reduce en 1 turno (mínimo 0).',
    icon: 'Timer',
    effectId: 'WEAPON_COOLDOWN_DOWN',
    value: 1,
    tier: 2
  },
  {
    id: 'SYNAPTIC_PRELOAD',
    name: 'Precarga Sináptica',
    description: 'La primera carta que juegas cada turno cuesta 1 de Energía menos (mínimo 0).',
    icon: 'Sparkles',
    effectId: 'FIRST_CARD_DISCOUNT',
    tier: 2
  },
  {
    id: 'PERSISTENT_SHIELD',
    name: 'Escudo Persistente',
    description: 'Conservas el 50% de tu Escudo al empezar el turno en lugar de perderlo por completo.',
    icon: 'ShieldCheck',
    effectId: 'SHIELD_RETENTION',
    value: 50,
    tier: 2
  },
  {
    id: 'SURPLUS_CAPACITOR',
    name: 'Condensador de Excedente',
    description: 'Al terminar tu turno ganas 3 de Escudo por cada punto de Energía sin gastar.',
    icon: 'BatteryCharging',
    effectId: 'UNSPENT_ENERGY_SHIELD',
    value: 3,
    tier: 2
  },
  {
    id: 'EXPANDED_POWER_CORE',
    name: 'Núcleo de Energía Ampliado',
    description: 'Aumenta en 1 tu Energía máxima por turno.',
    icon: 'Zap',
    effectId: 'MAX_ENERGY_UP',
    value: 1,
    tier: 3
  },

  // ==========================================================================
  // CYBER-OPERATIVO — 5
  // ==========================================================================
  {
    id: 'SHADOW_REFLEX',
    name: 'Reflejo de Sombra',
    description: 'Cada vez que tu Camuflaje evade un impacto, robas 1 carta.',
    icon: 'EyeOff',
    classId: 'CYBER_OPERATIVE',
    effectId: 'EVADE_DRAW',
    value: 1,
    tier: 1
  },
  {
    id: 'MARKED_WEAKPOINTS',
    name: 'Puntos Críticos Marcados',
    description: 'Infliges +3 de daño por impacto contra objetivos Vulnerables.',
    icon: 'Scan',
    classId: 'CYBER_OPERATIVE',
    effectId: 'VULNERABLE_BONUS_DAMAGE',
    value: 3,
    tier: 1
  },
  {
    id: 'DESTABILIZING_ROUNDS',
    name: 'Munición Desestabilizante',
    description: 'Cada impacto Perforante que daña la salud aplica 1 de Débil al objetivo.',
    icon: 'Target',
    classId: 'CYBER_OPERATIVE',
    effectId: 'PIERCE_APPLY_WEAK',
    value: 1,
    tier: 2
  },
  {
    id: 'GHOST_EXIT',
    name: 'Salida Fantasma',
    description: 'Cada vez que derrotas a un enemigo ganas 1 de Camuflaje.',
    icon: 'Ghost',
    classId: 'CYBER_OPERATIVE',
    effectId: 'KILL_CLOAK',
    value: 1,
    tier: 2
  },
  {
    id: 'EXECUTION_PROTOCOL',
    name: 'Protocolo de Ejecución',
    description: 'Ejecutar se activa cuando el objetivo está bajo el 50% de HP en vez del 30%.',
    icon: 'Skull',
    classId: 'CYBER_OPERATIVE',
    effectId: 'EXECUTE_THRESHOLD_UP',
    tier: 3
  },

  // ==========================================================================
  // EXO-DREADNOUGHT — 4
  // ==========================================================================
  {
    id: 'THERMITE_INJECTORS',
    name: 'Inyectores de Termita',
    description: 'Cada Quemadura que aplicas lleva +1 acumulación adicional.',
    icon: 'Flame',
    classId: 'EXO_DREADNOUGHT',
    effectId: 'BURN_AMPLIFY',
    value: 1,
    tier: 1
  },
  {
    id: 'REINFORCED_PROJECTORS',
    name: 'Proyectores Reforzados',
    description: 'Cada carta que te otorga Escudo genera 2 de Escudo adicional.',
    icon: 'Shield',
    classId: 'EXO_DREADNOUGHT',
    effectId: 'SHIELD_CARD_BONUS',
    value: 2,
    tier: 1
  },
  {
    id: 'ARMOR_RAGE',
    name: 'Rabia de Blindaje',
    description: 'Cuando un ataque te causa daño directo a la salud, ganas 4 de Sobrecarga.',
    icon: 'TrendingUp',
    classId: 'EXO_DREADNOUGHT',
    effectId: 'HP_DAMAGE_OVERCLOCK',
    value: 4,
    tier: 2
  },
  {
    id: 'SPIKED_CUIRASS',
    name: 'Coraza de Púas',
    description: 'Mientras tengas Escudo, cada impacto enemigo que conecta devuelve 3 de daño perforante al atacante.',
    icon: 'Swords',
    classId: 'EXO_DREADNOUGHT',
    effectId: 'SHIELDED_THORNS',
    value: 3,
    tier: 3
  },

  // ==========================================================================
  // NANO-MANCER — 4
  // ==========================================================================
  {
    id: 'VORACIOUS_NANITES',
    name: 'Nanitos Voraces',
    description: 'Cada Corrosión que aplicas lleva +1 acumulación adicional.',
    icon: 'Bug',
    classId: 'NANO_MANCER',
    effectId: 'CORROSION_AMPLIFY',
    value: 1,
    tier: 1
  },
  {
    id: 'REGENERATIVE_CULTURE',
    name: 'Cultivo Regenerativo',
    description: 'Comienzas cada combate con 3 de Regeneración.',
    icon: 'HeartPulse',
    classId: 'NANO_MANCER',
    effectId: 'REGEN_START',
    value: 3,
    tier: 1
  },
  {
    id: 'TACTICAL_COMPILER',
    name: 'Compilador Táctico',
    description: 'La primera carta de Protocolo o Desplegable que juegas cada turno roba 1 carta.',
    icon: 'Cpu',
    classId: 'NANO_MANCER',
    effectId: 'PROTOCOL_DRAW',
    value: 1,
    tier: 2
  },
  {
    id: 'CHAIN_CONTAGION',
    name: 'Contagio en Cadena',
    description: 'Cuando un enemigo muere, su Corrosión restante pasa al siguiente enemigo vivo.',
    icon: 'Waves',
    classId: 'NANO_MANCER',
    effectId: 'CORROSION_SPREAD',
    tier: 3
  },

  // ==========================================================================
  // ACECHADOR DEL VACÍO — 4
  // ==========================================================================
  {
    id: 'PERFECTED_SIPHON',
    name: 'Sifón Perfeccionado',
    description: 'El Sifón te cura el 50% del daño causado a la salud en vez del 30%.',
    icon: 'Droplets',
    classId: 'VOID_STALKER',
    effectId: 'SIPHON_AMPLIFY',
    value: 0.2,
    tier: 1
  },
  {
    id: 'COLLAPSE_THRESHOLD',
    name: 'Umbral de Colapso',
    description: 'Mientras tu HP esté bajo el 50%, ganas 1 de Energía adicional al inicio del turno.',
    icon: 'Activity',
    classId: 'VOID_STALKER',
    effectId: 'LOW_HP_ENERGY',
    value: 1,
    tier: 1
  },
  {
    id: 'BLOOD_ECONOMY',
    name: 'Pacto Económico',
    description: 'Las cartas que te cuestan HP cuestan 1 de Energía menos (mínimo 0).',
    icon: 'Anchor',
    classId: 'VOID_STALKER',
    effectId: 'SACRIFICE_DISCOUNT',
    value: 1,
    tier: 2
  },
  {
    id: 'POWER_OFFERING',
    name: 'Ofrenda de Poder',
    description: 'Cada vez que una carta te hace pagar HP, ganas 3 de Sobrecarga.',
    icon: 'Syringe',
    classId: 'VOID_STALKER',
    effectId: 'SACRIFICE_OVERCLOCK',
    value: 3,
    tier: 3
  },

  // ==========================================================================
  // EXPANSIONS — only offered where their content is in play
  // ==========================================================================
  {
    id: 'TIRED_SEALS',
    name: 'Juntas Fatigadas',
    description: 'Cada Presión que aplicas a un enemigo lleva +1 adicional.',
    icon: 'CircleGauge',
    effectId: 'PRESSURE_AMPLIFY',
    value: 1,
    tier: 1,
    expansion: 'FOSA'
  },
  {
    id: 'SHOCK_WAVE',
    name: 'Onda de Choque',
    description: 'Cuando un enemigo implosiona, los demás reciben 8 de daño.',
    icon: 'Waves',
    effectId: 'IMPLOSION_AREA',
    value: 8,
    tier: 2,
    expansion: 'FOSA'
  },
  {
    id: 'PERFECT_TAKE',
    name: 'Toma Perfecta',
    description: 'Las cartas que se repiten por Eco infligen +3 de daño por impacto y generan +3 de Escudo, si ya hacían una u otra cosa.',
    icon: 'TrendingUp',
    effectId: 'ECHO_POWER',
    value: 3,
    tier: 1,
    expansion: 'BUCLE'
  },
  {
    id: 'MUSCLE_MEMORY',
    name: 'Memoria Muscular',
    description: 'El primer Eco de cada turno roba 1 carta.',
    icon: 'Layers',
    effectId: 'ECHO_DRAW',
    value: 1,
    tier: 2,
    expansion: 'BUCLE'
  }
];

export const TALENTS: Record<string, Talent> = TALENT_LIST.reduce(
  (acc, talent) => {
    acc[talent.id] = talent;
    return acc;
  },
  {} as Record<string, Talent>
);

// ----------------------------------------------------------------------------
// XP and levels (SPEC §4.2)
// ----------------------------------------------------------------------------

/** Total XP required to reach level n is XP_THRESHOLDS[n - 1]. */
export const XP_THRESHOLDS: number[] = [0, 70, 160, 280, 430, 610, 820, 1060, 1330, 1640];

export const MAX_LEVEL = 10;

export function getLevelForXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < XP_THRESHOLDS.length; i++) {
    if (xp >= XP_THRESHOLDS[i]) level = i + 1;
    else break;
  }
  return Math.min(MAX_LEVEL, Math.max(1, level));
}

/** Highest talent tier unlocked: 1 from level 2, 2 from level 4, 3 from level 6. */
export function maxTierForLevel(level: number): number {
  if (level >= 6) return 3;
  if (level >= 4) return 2;
  return 1;
}

/**
 * Three distinct talent offers for a level-up. Owned talents are excluded
 * unless they are stackable. Returns fewer than `count` only if the pool is
 * genuinely smaller.
 */
export function rollTalentChoices(
  rng: Rng,
  classId: string,
  level: number,
  ownedTalentIds: string[],
  count: number = 3,
  expansions: ExpansionId[] = []
): Talent[] {
  const maxTier = maxTierForLevel(level);
  const owned = new Set(ownedTalentIds);

  const pool = TALENT_LIST.filter(talent => {
    if (talent.classId && talent.classId !== classId) return false;
    if (talent.tier > maxTier) return false;
    if (!inPool(talent, expansions)) return false;
    if (owned.has(talent.id) && !talent.stackable) return false;
    return true;
  });

  return rng.shuffle(pool).slice(0, count);
}
