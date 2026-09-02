import { MetaUpgrade } from '../types/game';

export const META_UPGRADES_DATABASE: MetaUpgrade[] = [
  {
    id: 'HULL_REINFORCEMENT',
    name: 'Blindaje Molecular Subdérmico',
    description: '+6 HP Máxima permanente al inicio de cada incursión.',
    cost: 30,
    level: 0,
    maxLevel: 3,
    icon: 'Heart',
    effect: '+6 HP Máx'
  },
  {
    id: 'SHIELD_CAPACITOR',
    name: 'Condensador de Escudo Inicial',
    description: '+4 de Escudo de fase automático al comenzar cualquier combate.',
    cost: 25,
    level: 0,
    maxLevel: 3,
    icon: 'Shield',
    effect: '+4 Escudo Inicio'
  },
  {
    id: 'STARTING_CREDITS',
    name: 'Chip de Cripto-Fondos Clasificados',
    description: '+25 Créditos de inicio en cada nueva expedición.',
    cost: 20,
    level: 0,
    maxLevel: 3,
    icon: 'Coins',
    effect: '+25 Créditos Inicio'
  },
  {
    id: 'RESERVE_CELL',
    name: 'Batería de Reserva de Turno 1',
    description: 'Comienzas el primer turno de cada combate con +1 punto de Energía adicional.',
    cost: 50,
    level: 0,
    maxLevel: 2,
    icon: 'Zap',
    effect: '+1 Energía Turno 1'
  },
  {
    id: 'WEAPON_OVERCLOCK',
    name: 'Calibración Térmica de Arma',
    description: 'Tu arma activa inicial causa +2 de daño o genera +2 de escudo adicional.',
    cost: 40,
    level: 0,
    maxLevel: 2,
    icon: 'Crosshair',
    effect: '+2 Efecto de Arma'
  }
];
