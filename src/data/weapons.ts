// ============================================================================
// VOIDCASTER v3 — active weapons.
// Cooldown semantics (SPEC §1.6): after use `currentCooldown = cooldown + 1`
// and it ticks down at the start of every player turn. So cooldown 1 means the
// weapon is available every OTHER turn, cooldown 2 every third turn.
// `pierce` and `heal` are plain data fields — no baseId special cases.
// ============================================================================

import { Weapon } from '../types/game';

export const WEAPONS: Record<string, Weapon> = {
  GAUSS_SIDEARM: {
    id: 'GAUSS_SIDEARM',
    name: 'Pistola Gauss Silenciada',
    description: 'Inflige 7 de daño cinético que ignora el Escudo (Perforante). Se recarga 1 turno.',
    energyCost: 1,
    energyType: 'KINETIC',
    cooldown: 1,
    currentCooldown: 0,
    damage: 7,
    pierce: true,
    icon: 'Crosshair',
    flavor: 'Arma reglamentaria de operaciones encubiertas en estaciones orbitales.',
    costInShop: 90
  },
  PLASMA_CLAYMORE: {
    id: 'PLASMA_CLAYMORE',
    name: 'Espadón de Plasma Mk.IV',
    description: 'Inflige 8 de daño de plasma y aplica 3 de Quemadura. Se recarga 1 turno.',
    energyCost: 1,
    energyType: 'PLASMA',
    cooldown: 1,
    currentCooldown: 0,
    damage: 8,
    statusType: 'BURN',
    statusValue: 3,
    icon: 'Flame',
    flavor: 'Hoja de superaleación envuelta en un campo de confinamiento magnético de plasma.',
    costInShop: 90
  },
  NANITE_INJECTOR: {
    id: 'NANITE_INJECTOR',
    name: 'Guantelete Inyector de Nanitos',
    description: 'Genera 7 de Escudo y aplica 3 de Corrosión. Se recarga 1 turno.',
    energyCost: 1,
    energyType: 'CYBER',
    cooldown: 1,
    currentCooldown: 0,
    shield: 7,
    statusType: 'CORROSION',
    statusValue: 3,
    icon: 'Cpu',
    flavor: 'Micro-fábrica portátil capaz de programar nanomaquinaria ofensiva y defensiva.',
    costInShop: 90
  },
  VOID_HARVESTER: {
    id: 'VOID_HARVESTER',
    name: 'Cosechador del Vacío',
    description: 'Inflige 7 de daño entrópico que ignora el Escudo (Perforante) y te cura 1 de HP. Se recarga 1 turno.',
    energyCost: 1,
    energyType: 'VOID',
    cooldown: 1,
    currentCooldown: 0,
    damage: 7,
    heal: 1,
    pierce: true,
    icon: 'Skull',
    flavor: 'Canalizador psiónico que abre micro-fisuras hacia el vacío cuántico.',
    costInShop: 90
  },
  RAILGUN_SNIPER: {
    id: 'RAILGUN_SNIPER',
    name: 'Rifle de Riel Orbital',
    description: 'Inflige 16 de daño cinético pesado. Se recarga 2 turnos.',
    energyCost: 2,
    energyType: 'KINETIC',
    cooldown: 2,
    currentCooldown: 0,
    damage: 16,
    icon: 'Zap',
    flavor: 'Acelera proyectiles de tungsteno a Mach 7 usando solenoides superconductores.',
    costInShop: 110
  },
  TESLA_DISRUPTOR: {
    id: 'TESLA_DISRUPTOR',
    name: 'Disruptor Tesla EMP',
    description: 'Inflige 5 de daño eléctrico y aplica 2 de EMP. Se recarga 1 turno.',
    energyCost: 1,
    energyType: 'CYBER',
    cooldown: 1,
    currentCooldown: 0,
    damage: 5,
    statusType: 'SHOCK',
    statusValue: 2,
    icon: 'Radio',
    flavor: 'Emite pulsos electromagnéticos de alta frecuencia que fríen sistemas nerviosos y circuitos.',
    costInShop: 100
  }
};
