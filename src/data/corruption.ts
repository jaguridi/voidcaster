import { CorruptionModifier } from '../types/game';

export const CORRUPTION_LEVELS: CorruptionModifier[] = [
  {
    level: 0,
    name: 'Nivel 0: Protocolo Estándar',
    description: 'Parámetros reglamentarios sin alteraciones en los sensores ni en la hostilidad de la estación.',
    shardMultiplier: 1.0
  },
  {
    level: 1,
    name: 'Nivel 1: Sensores Agresivos',
    description: 'Los sistemas de puntería enemigos están sobrecargados. Todos los enemigos infligen +15% de daño.',
    shardMultiplier: 1.25
  },
  {
    level: 2,
    name: 'Nivel 2: Infección de Firmware',
    description: 'Comienzas la incursión con 1 carta de [Malware: Glitch de Memoria] infectando tu mazo y cada sector añade un tercer combate en la planta 1. Los enemigos siguen infligiendo +15% de daño.',
    shardMultiplier: 1.5
  },
  {
    level: 3,
    name: 'Nivel 3: Mercado Negro Inflacionario',
    description: 'Los enemigos infligen +25% de daño y todos tienen +15% de salud máxima. Además, contrabandistas y estaciones de forja cobran un +30% de créditos por todos los suministros.',
    shardMultiplier: 1.75
  },
  {
    level: 4,
    name: 'Nivel 4: Mutación de Élite',
    description: 'Los enemigos Élite tienen un +20% de salud máxima en vez del +15% general. El daño enemigo sigue en +25%.',
    shardMultiplier: 2.0
  },
  {
    level: 5,
    name: 'Nivel 5: Colapso de la Singularidad',
    description: 'La realidad se desmorona: los enemigos infligen +32% de daño, los Élite comienzan cada combate con 5 de Sobrecarga y el Jefe Final cuenta con +50 HP y +25 de Escudo de distorsión gravitacional.',
    shardMultiplier: 2.5
  }
];
