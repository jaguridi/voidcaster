import { CorruptionModifier } from '../types/game';

/** Difficulty rules, indexed by corruption level. The engine and the texts below both read them. */
export const CORRUPTION_ATTACK = [1, 1.09, 1.15, 1.17, 1.2, 1.25];
export const CORRUPTION_HEALTH = [1, 1, 1, 1, 1.05, 1.08];
/** Each of these rules weighs about as much as 10% more damage, so no two arrive at the same level. */
export const CORRUPTION_EXTRA_FIGHT_LEVEL = 2;
export const CORRUPTION_MALWARE_LEVEL = 3;
/** From level 4 on elites use this over their base health instead of the general bonus. */
export const CORRUPTION_ELITE_HEALTH = 1.2;
export const CORRUPTION_ELITE_OVERCLOCK = 5;
/** Level 5: flat extra for the final boss. */
export const CORRUPTION_FINAL_BOSS = { hp: 50, shield: 25 };

const more = (factor: number) => `+${Math.round((factor - 1) * 100)}%`;

export const CORRUPTION_LEVELS: CorruptionModifier[] = [
  {
    level: 0,
    name: 'Nivel 0: Protocolo Estándar',
    description: 'La estación tal como es: pensada para que casi nadie vuelva sin lo que se instala en el laboratorio. Los demás niveles se suman a este.',
    shardMultiplier: 1.0
  },
  {
    level: 1,
    name: 'Nivel 1: Sensores Agresivos',
    description: `Los sistemas de puntería enemigos están sobrecargados. Todos los enemigos infligen ${more(CORRUPTION_ATTACK[1])} de daño.`,
    shardMultiplier: 1.25
  },
  {
    level: 2,
    name: 'Nivel 2: Patrullas Reforzadas',
    description: `Cada sector añade un tercer combate en la planta 1. Los enemigos infligen ${more(CORRUPTION_ATTACK[2])} de daño.`,
    shardMultiplier: 1.5
  },
  {
    level: 3,
    name: 'Nivel 3: Infección de Firmware',
    description: `Comienzas la incursión con 1 carta de [Malware: Glitch de Memoria] infectando tu mazo, y contrabandistas y estaciones de forja cobran un +30% de créditos por todos los suministros. Los enemigos infligen ${more(CORRUPTION_ATTACK[3])} de daño. Se mantiene el tercer combate.`,
    shardMultiplier: 1.75
  },
  {
    level: 4,
    name: 'Nivel 4: Mutación de Élite',
    description: `Los enemigos Élite tienen ${more(CORRUPTION_ELITE_HEALTH)} de salud máxima y el resto, ${more(CORRUPTION_HEALTH[4])}. Todos infligen ${more(CORRUPTION_ATTACK[4])} de daño. Se mantienen las reglas anteriores.`,
    shardMultiplier: 2.0
  },
  {
    level: 5,
    name: 'Nivel 5: Colapso de la Singularidad',
    description: `La realidad se desmorona: los enemigos infligen ${more(CORRUPTION_ATTACK[5])} de daño y tienen ${more(CORRUPTION_HEALTH[5])} de salud máxima (los Élite, ${more(CORRUPTION_ELITE_HEALTH)}), los Élite comienzan cada combate con ${CORRUPTION_ELITE_OVERCLOCK} de Sobrecarga y el Jefe Final suma +${CORRUPTION_FINAL_BOSS.hp} HP y +${CORRUPTION_FINAL_BOSS.shield} de Escudo de distorsión gravitacional.`,
    shardMultiplier: 2.5
  }
];
