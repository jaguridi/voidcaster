import { Weapon } from '../types/game';

export const WEAPONS: Record<string, Weapon> = {
  GAUSS_SIDEARM: {
    id: 'GAUSS_SIDEARM',
    name: 'Pistola Gauss Silenciada',
    description: 'Inflige 7 de daño cinético perforante. Enfriamiento: 1 turno.',
    energyCost: 1,
    energyType: 'KINETIC',
    cooldown: 1,
    currentCooldown: 0,
    damage: 7,
    icon: 'Crosshair',
    flavor: 'Arma reglamentaria de operaciones encubiertas en estaciones orbitales.'
  },
  PLASMA_CLAYMORE: {
    id: 'PLASMA_CLAYMORE',
    name: 'Espadón de Plasma Mk.IV',
    description: 'Inflige 10 de daño de plasma y aplica 3 de Quemadura. Enfriamiento: 1 turno.',
    energyCost: 1,
    energyType: 'PLASMA',
    cooldown: 1,
    currentCooldown: 0,
    damage: 10,
    statusType: 'BURN',
    statusValue: 3,
    icon: 'Flame',
    flavor: 'Hoja de superaleación envuelta en un campo de confinamiento magnético de plasma.'
  },
  NANITE_INJECTOR: {
    id: 'NANITE_INJECTOR',
    name: 'Guantelete Inyector de Nanitos',
    description: 'Genera 5 de Escudo y aplica 2 de Corrosión. Enfriamiento: 1 turno.',
    energyCost: 1,
    energyType: 'CYBER',
    cooldown: 1,
    currentCooldown: 0,
    shield: 5,
    statusType: 'CORROSION',
    statusValue: 2,
    icon: 'Cpu',
    flavor: 'Micro-fábrica portátil capaz de programar nanomaquinaria ofensiva y defensiva.'
  },
  VOID_HARVESTER: {
    id: 'VOID_HARVESTER',
    name: 'Cosechador del Vacío',
    description: 'Inflige 7 de daño y absorbe 2 de vida con Sifón. Enfriamiento: 1 turno.',
    energyCost: 1,
    energyType: 'VOID',
    cooldown: 1,
    currentCooldown: 0,
    damage: 7,
    icon: 'Skull',
    flavor: 'Canalizador psiónico que abre micro-fisuras hacia el vacío cuántico.'
  },
  RAILGUN_SNIPER: {
    id: 'RAILGUN_SNIPER',
    name: 'Rifle de Riel Orbital',
    description: 'Inflige 16 de daño cinético pesado. Se recarga cada 2 turnos.',
    energyCost: 2,
    energyType: 'KINETIC',
    cooldown: 2,
    currentCooldown: 0,
    damage: 16,
    icon: 'Zap',
    flavor: 'Acelera proyectiles de tungsteno a Mach 7 usando solenoides superconductores.'
  },
  TESLA_DISRUPTOR: {
    id: 'TESLA_DISRUPTOR',
    name: 'Disruptor Tesla EMP',
    description: 'Inflige 5 de daño eléctrico y aplica 2 de EMP / Descarga.',
    energyCost: 1,
    energyType: 'CYBER',
    cooldown: 1,
    currentCooldown: 0,
    damage: 5,
    statusType: 'SHOCK',
    statusValue: 2,
    icon: 'Radio',
    flavor: 'Emite pulsos electromagnéticos de alta frecuencia que fríen sistemas nerviosos y circuitos.'
  }
};
