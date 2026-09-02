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
    description: 'Comienzas la incursión con 1 carta de [Malware: Glitch de Memoria] infectando tu mazo.',
    shardMultiplier: 1.5
  },
  {
    level: 3,
    name: 'Nivel 3: Mercado Negro Inflacionario',
    description: 'Los contrabandistas y estaciones de forja cobran un +30% de créditos por todos los suministros.',
    shardMultiplier: 1.75
  },
  {
    level: 4,
    name: 'Nivel 4: Mutación de Élite',
    description: 'Los enemigos Élite tienen un +25% de salud máxima y comienzan cada combate con Sobrecarga activa.',
    shardMultiplier: 2.0
  },
  {
    level: 5,
    name: 'Nivel 5: Colapso de la Singularidad',
    description: 'La realidad se desmorona. El Jefe Final cuenta con +50 HP y genera un escudo de distorsión gravitacional.',
    shardMultiplier: 2.5
  }
];
