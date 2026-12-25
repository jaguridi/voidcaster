// The stories a run can follow. A run never stores its story: the sector it is in says it,
// so every save from before the expansions is already a CORE run.
import type { ExpansionId } from '../types/game';
import { ALARM_EVERY, ALARM_REWIND, CombatRules, VENT_PER_ENERGY } from '../engine/dynamics';

export type StoryId = 'CORE' | ExpansionId;

export interface Story {
  id: StoryId;
  /** Content it adds to the pools of its runs. */
  expansion?: ExpansionId;
  name: string;
  tagline: string;
  /** What you are told before going. */
  intro: string;
  /** The rule that sets it apart, in one plain sentence per item. */
  dynamics: Array<{ name: string; text: string }>;
  sectors: number[];
  rules: Record<number, CombatRules>;
  /** Encounter ids that end the story. */
  finals: string[];
  scene: string;
  victoryScene: string;
  /** The line the run history keeps of a victory. */
  victory: string;
  color: string;
}

const rewound = Math.round(ALARM_REWIND * 100);

export const STORIES: Story[] = [
  {
    id: 'CORE',
    name: 'La Singularidad',
    tagline: 'La historia original',
    intro: 'Tres sectores te separan del Núcleo: el carguero Tártaro, los bajos fondos de Nova y la esfera que rodea a una estrella muerta. Alguien te pidió que vinieras.',
    dynamics: [],
    sectors: [1, 2, 3],
    rules: {},
    finals: ['s3_boss_singularity', 's3_boss_singularity_mapped', 's3_boss_choir'],
    scene: 'title',
    victoryScene: 'victory',
    victory: 'Singularidad sellada.',
    color: '#00f0ff'
  },
  {
    id: 'FOSA',
    expansion: 'FOSA',
    name: 'La Fosa',
    tagline: 'Expansión I',
    intro: 'La voz que pidió que vinieras no salía de la estación. Venía de abajo: de Leteo, la luna de hielo, por un cable que se hunde once kilómetros. Alguien ha estado tirando de él.',
    dynamics: [
      { name: 'Presión', text: 'Se acumula y no baja sola. Al llegar a 10, quien la lleva implosiona. Vale para ellos y para ti.' },
      { name: 'Profundidad', text: `Cada turno el agua te añade Presión. La energía que no gastas la saca: ${VENT_PER_ENERGY} por punto.` }
    ],
    sectors: [11, 12],
    rules: { 11: { depth: 1 }, 12: { depth: 2 } },
    finals: ['s12_boss_listener'],
    scene: 'story_fosa',
    victoryScene: 'victory_fosa',
    victory: 'La voz del cable se ha callado.',
    color: '#7fe9dc'
  },
  {
    id: 'BUCLE',
    expansion: 'BUCLE',
    name: 'Turno de guardia',
    tagline: 'Expansión II',
    intro: 'Atracas en el Muelle 7 y las luces funcionan. Hay gente. El calendario de la pared marca nueve años menos y una voz conocida, todavía con cuerpo, te pide la documentación. Esta noche ocurre el accidente. Otra vez.',
    dynamics: [
      { name: 'Eco', text: 'Hay cartas que se repiten gratis al empezar tu turno siguiente.' },
      { name: 'Alarma', text: `Cada ${ALARM_EVERY} turnos la noche vuelve a empezar: todo el que siga vivo, tú también, recupera el ${rewound}% del HP perdido desde la última.` }
    ],
    sectors: [21, 22],
    rules: { 21: { alarm: ALARM_EVERY }, 22: { alarm: ALARM_EVERY } },
    finals: ['s22_boss_first'],
    scene: 'story_bucle',
    victoryScene: 'victory_bucle',
    victory: 'El reloj marca las tres y quince.',
    color: '#ff5a4f'
  }
];

export const storyById = (id: StoryId): Story => STORIES.find(s => s.id === id) ?? STORIES[0];
/** The prologue (sector 0) belongs to the original story. */
export const storyOfSector = (sectorId: number): Story => STORIES.find(s => s.sectors.includes(sectorId)) ?? STORIES[0];
/** The sector after this one, or null when beating its boss ends the story. */
export const nextSectorId = (sectorId: number): number | null => {
  const { sectors } = storyOfSector(sectorId);
  return sectors[sectors.indexOf(sectorId) + 1] ?? null;
};
/** 1-based position of a sector inside its story, and how many there are. */
export const sectorPosition = (sectorId: number): { index: number; total: number } => {
  const { sectors } = storyOfSector(sectorId);
  return { index: Math.max(1, sectors.indexOf(sectorId) + 1), total: sectors.length };
};
export const combatRulesFor = (sectorId: number): CombatRules | undefined => storyOfSector(sectorId).rules[sectorId];
export const isFinalEncounter = (encounterId: string): boolean => STORIES.some(s => s.finals.includes(encounterId));
/** Expansion content a run may find: its story's and its specialization's. */
export const runExpansions = (sectorId: number, subclassExpansion?: ExpansionId): ExpansionId[] =>
  [...new Set([storyOfSector(sectorId).expansion, subclassExpansion].filter((e): e is ExpansionId => !!e))];
export const inPool = (item: { expansion?: ExpansionId }, expansions: ExpansionId[]): boolean =>
  !item.expansion || expansions.includes(item.expansion);
