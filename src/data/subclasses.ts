// Two specializations per class. A specialization keeps its class id, so talents, card
// affinity and class options still apply; it swaps the passive, the weapon and the deck.
import type { CharacterClass, ExpansionId, Weapon } from '../types/game';
import {
  DOUBLE_TAKE_ATTACK, ETERNAL_GUARD_SHIELD, FLOODED_LUNGS_PRESSURE, PRESSURE_HULL, PREVIOUS_DEATH, SYMBIOSIS_CORROSION, SYMBIOSIS_HEAL, SYMBIOSIS_PRESSURE,
  TIGHT_LINE_PRESSURE, WINDING_ENERGY
} from '../engine/dynamics';
import { CHARACTER_CLASSES } from './classes';
import { WEAPONS } from './weapons';

export interface Subclass {
  id: string;
  classId: string;
  /** Whose content its runs also find, in any story. */
  expansion: ExpansionId;
  name: string;
  title: string;
  description: string;
  maxHp: number;
  startingShield: number;
  weapon: Weapon;
  startingDeck: string[];
  passiveName: string;
  passiveDescription: string;
  icon: string;
  avatarImage: string;
  glowColor: string;
}

const ORDINAL = ['', 'primer', 'segundo', 'tercer'];

export const SUBCLASSES: Subclass[] = [
  {
    id: 'HARPOONER',
    classId: 'CYBER_OPERATIVE',
    expansion: 'FOSA',
    name: 'Arponero',
    title: 'Quien Sostiene el Cable',
    description: 'Dejó el camuflaje por un carrete de once kilómetros. No persigue a nadie: engancha, tensa y espera a que el agua haga su parte.',
    maxHp: 76,
    startingShield: 6,
    weapon: WEAPONS.HARPOON_GUN,
    startingDeck: ['KINETIC_STRIKE', 'KINETIC_STRIKE', 'HARPOON_SHOT', 'CABLE_SNAP', 'TACTICAL_ROLL', 'STIM_INJECTION', 'SCRAP_SHIELD'],
    passiveName: 'Línea Tensa',
    passiveDescription: `La primera carta de Ataque que juegas cada turno aplica ${TIGHT_LINE_PRESSURE} de Presión al objetivo.`,
    icon: 'Anchor',
    avatarImage: 'harpooner',
    glowColor: '#5ec8e0'
  },
  {
    id: 'CHRONOSHOOTER',
    classId: 'CYBER_OPERATIVE',
    expansion: 'BUCLE',
    name: 'Cronotirador',
    title: 'El Que Ya Ha Disparado',
    description: 'Apunta al sitio donde alguien estará. Lo sabe porque ha estado allí las noches anteriores, con la misma arma y peor humor.',
    maxHp: 75,
    startingShield: 6,
    weapon: WEAPONS.YESTERDAY_REVOLVER,
    startingDeck: ['KINETIC_STRIKE', 'KINETIC_STRIKE', 'DEJA_VU_SHOT', 'HEAD_START', 'TACTICAL_ROLL', 'STIM_INJECTION', 'SCRAP_SHIELD'],
    passiveName: 'Doble Toma',
    passiveDescription: `El ${ORDINAL[DOUBLE_TAKE_ATTACK]} Ataque que juegas cada turno gana Eco: se repite gratis al empezar tu turno siguiente.`,
    icon: 'Timer',
    avatarImage: 'chronoshooter',
    glowColor: '#ffd166'
  },
  {
    id: 'BATHYNAUT',
    classId: 'EXO_DREADNOUGHT',
    expansion: 'FOSA',
    name: 'Batinauta',
    title: 'Casco de Gran Cota',
    description: 'Su armadura se diseñó para bajar, no para pelear. Resulta que es lo mismo: aguantar hasta que lo de fuera se rompa primero.',
    maxHp: 92,
    startingShield: 8,
    weapon: WEAPONS.ANCHOR_HAMMER,
    startingDeck: ['KINETIC_STRIKE', 'KINETIC_STRIKE', 'HEAVY_BASH', 'RIOT_BARRIER', 'BALLAST_PLATING', 'PLASMA_BOLT', 'CRUSH_DEPTH'],
    passiveName: 'Casco a Presión',
    passiveDescription: `Cada impacto enemigo que golpea tu Escudo aplica ${PRESSURE_HULL} de Presión al atacante.`,
    icon: 'ShieldHalf',
    avatarImage: 'bathynaut',
    glowColor: '#e0a458'
  },
  {
    id: 'SHIFT_WARDEN',
    classId: 'EXO_DREADNOUGHT',
    expansion: 'BUCLE',
    name: 'Centinela',
    title: 'Turno sin Relevo',
    description: 'Le dijeron que alguien vendría a sustituirle por la mañana. Lleva nueve años sosteniendo la misma puerta y la misma noche.',
    maxHp: 90,
    startingShield: 6,
    weapon: WEAPONS.SHIFT_BULWARK,
    startingDeck: ['KINETIC_STRIKE', 'KINETIC_STRIKE', 'HEAVY_BASH', 'RIOT_BARRIER', 'YESTERDAY_SHIELD', 'YESTERDAY_SHIELD', 'PLASMA_BOLT'],
    passiveName: 'Guardia Eterna',
    passiveDescription: `Al empezar tu turno conservas hasta ${ETERNAL_GUARD_SHIELD} de Escudo en lugar de perderlo todo.`,
    icon: 'ShieldCheck',
    avatarImage: 'shift_warden',
    glowColor: '#ff8c5a'
  },
  {
    id: 'ABYSSAL_BREEDER',
    classId: 'NANO_MANCER',
    expansion: 'FOSA',
    name: 'Criador Abisal',
    title: 'Huésped de la Colonia',
    description: 'Cambió los nanobots por algo que ya vivía ahí abajo. Es más lento, come más y nunca ha necesitado una actualización.',
    maxHp: 86,
    startingShield: 8,
    weapon: WEAPONS.SPORE_SAC,
    startingDeck: ['NANITE_SWARM', 'NANITE_SWARM', 'BATHYAL_BUOY', 'DEFENSE_DRONE', 'NANITE_REPAIR_CLOUD', 'ICE_BREAKER_HACK', 'ENERGY_CELL'],
    passiveName: 'Simbiosis',
    passiveDescription: `Cada vez que una de tus unidades desplegadas actúa, aplica además ${SYMBIOSIS_PRESSURE} de Presión y ${SYMBIOSIS_CORROSION} de Corrosión al objetivo, y te cura ${SYMBIOSIS_HEAL} de HP.`,
    icon: 'Bug',
    avatarImage: 'abyssal_breeder',
    glowColor: '#6fe3b4'
  },
  {
    id: 'CLOCKMAKER',
    classId: 'NANO_MANCER',
    expansion: 'BUCLE',
    name: 'Relojero',
    title: 'Mantenimiento de las Horas',
    description: 'Sus máquinas no llevan batería ni programa. Les da cuerda por la noche y por la mañana ya habían empezado.',
    maxHp: 86,
    startingShield: 8,
    weapon: WEAPONS.WINDING_KEY,
    startingDeck: ['NANITE_SWARM', 'NANITE_SWARM', 'SCHEDULED_TASK', 'CLOCKWORK_DRONE', 'DEFENSE_DRONE', 'ROLLBACK', 'NANITE_REPAIR_CLOUD'],
    passiveName: 'Cuerda Completa',
    passiveDescription: `Tus unidades desplegadas actúan también en el momento de desplegarlas, sin gastar turnos, y cada despliegue te devuelve ${WINDING_ENERGY} de Energía.`,
    icon: 'Timer',
    avatarImage: 'clockmaker',
    glowColor: '#d9b46a'
  },
  {
    id: 'DROWNED',
    classId: 'VOID_STALKER',
    expansion: 'FOSA',
    name: 'Ahogado',
    title: 'El Que Subió Solo',
    description: 'Estuvo cuatro días al otro lado del cable y volvió sin traje. Respira por costumbre. Cada herida suya la siente quien esté más cerca.',
    maxHp: 68,
    startingShield: 4,
    weapon: WEAPONS.BOAT_HOOK,
    startingDeck: ['VOID_DART', 'VOID_DART', 'ENTROPIC_SHIELD', 'ENTROPIC_SHIELD', 'DROWNING_GRASP', 'BLACK_TIDE', 'SOUL_DRAIN'],
    passiveName: 'Agua en los Pulmones',
    passiveDescription: `Cada vez que una carta te hace pagar HP, todos los enemigos reciben ${FLOODED_LUNGS_PRESSURE} de Presión.`,
    icon: 'Droplets',
    avatarImage: 'drowned',
    glowColor: '#7d8cff'
  },
  {
    id: 'REOFFENDER',
    classId: 'VOID_STALKER',
    expansion: 'BUCLE',
    name: 'Reincidente',
    title: 'Fallecido en Varias Ocasiones',
    description: 'Ha muerto en este pasillo más veces de las que puede contar. Ya no le impresiona. Tampoco le sale peor.',
    maxHp: 70,
    startingShield: 4,
    weapon: WEAPONS.BORROWED_KNIFE,
    startingDeck: ['VOID_DART', 'VOID_DART', 'ENTROPIC_SHIELD', 'ENTROPIC_SHIELD', 'WOUND_TO_COME', 'SOUL_DRAIN', 'STIM_INJECTION'],
    passiveName: 'Muerte Anterior',
    passiveDescription: `Una vez por combate, al quedar por debajo del ${Math.round(PREVIOUS_DEATH.below * 100)}% de tu HP, curas ${PREVIOUS_DEATH.heal} de HP y ganas ${PREVIOUS_DEATH.cloak} de Camuflaje.`,
    icon: 'RotateCcw',
    avatarImage: 'reoffender',
    glowColor: '#ff5a6e'
  }
];

export const subclassesOf = (classId: string): Subclass[] => SUBCLASSES.filter(s => s.classId === classId);
export const subclassById = (id?: string | null): Subclass | undefined => (id ? SUBCLASSES.find(s => s.id === id) : undefined);

/** The class a run starts with. An unknown or foreign specialization is ignored. */
export function resolveClass(classId: string, subclassId?: string | null): CharacterClass {
  const base = CHARACTER_CLASSES.find(c => c.id === classId) ?? CHARACTER_CLASSES[0];
  const sub = subclassById(subclassId);
  if (!sub || sub.classId !== base.id) return base;
  return {
    ...base,
    subclass: sub.id,
    name: sub.name,
    title: sub.title,
    description: sub.description,
    maxHp: sub.maxHp,
    startingShield: sub.startingShield,
    weapon: sub.weapon,
    startingDeck: sub.startingDeck,
    passiveName: sub.passiveName,
    passiveDescription: sub.passiveDescription,
    icon: sub.icon,
    avatarImage: sub.avatarImage,
    glowColor: sub.glowColor
  };
}
