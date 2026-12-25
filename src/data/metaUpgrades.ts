// The laboratory: what shards buy between runs. Each upgrade lists its value per level, and
// both the text the player reads and the bonus a run receives come from that list.
import type { MetaUpgrade } from '../types/game';

export type LabId =
  | 'HULL_REINFORCEMENT' | 'SHIELD_CAPACITOR' | 'FIELD_MEDICINE' | 'LAST_BREATH'
  | 'WEAPON_OVERCLOCK' | 'HONED_DECK' | 'LOCKER_CARD' | 'IMPLANT_BAY'
  | 'RESERVE_CELL' | 'TRAINING' | 'STARTING_CREDITS' | 'SALVAGE' | 'REROLL';

interface LabUpgrade {
  id: LabId;
  branch: 'Aguantar' | 'Golpear' | 'Preparar';
  name: string;
  icon: string;
  cost: number;
  values: number[];
  /** What a level does, in the present tense. */
  text: (value: number) => string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const LAB: LabUpgrade[] = [
  { id: 'HULL_REINFORCEMENT', branch: 'Aguantar', name: 'Blindaje Subdérmico', icon: 'Heart', cost: 30, values: [5, 10, 15, 20, 25],
    text: v => `Empiezas con ${v} de HP máxima adicional.` },
  { id: 'SHIELD_CAPACITOR', branch: 'Aguantar', name: 'Condensador de Escudo', icon: 'Shield', cost: 30, values: [3, 6, 9],
    text: v => `Empiezas cada combate con ${v} de Escudo adicional.` },
  { id: 'FIELD_MEDICINE', branch: 'Aguantar', name: 'Medicina de Campaña', icon: 'HeartPulse', cost: 45, values: [2, 3, 5],
    text: v => `Recuperas ${v} de HP después de cada combate ganado.` },
  { id: 'LAST_BREATH', branch: 'Aguantar', name: 'Segundo Aliento', icon: 'RotateCcw', cost: 90, values: [25, 40],
    text: v => `Una vez por incursión, en lugar de morir te levantas con el ${v}% de tu HP.` },
  { id: 'WEAPON_OVERCLOCK', branch: 'Golpear', name: 'Calibración de Arma', icon: 'Crosshair', cost: 40, values: [2, 3, 5],
    text: v => `Tu arma inflige ${v} más de daño y genera ${v} más de Escudo, si ya hacía una u otra cosa.` },
  { id: 'HONED_DECK', branch: 'Golpear', name: 'Mazo Afinado', icon: 'TrendingUp', cost: 45, values: [2, 4, 7],
    text: v => (v >= 7 ? 'Todas tus cartas iniciales empiezan mejoradas.' : `${v} de tus cartas iniciales empiezan mejoradas.`) },
  { id: 'RESERVE_CELL', branch: 'Golpear', name: 'Célula de Reserva', icon: 'Zap', cost: 60, values: [1, 2],
    text: v => `Tienes ${v} más de Energía en el primer turno de cada combate.` },
  { id: 'TRAINING', branch: 'Golpear', name: 'Entrenamiento Previo', icon: 'Activity', cost: 80, values: [1, 2],
    text: v => `Empiezas en el nivel ${v + 1}: eliges ${plural(v, 'talento', 'talentos')} antes de salir.` },
  { id: 'LOCKER_CARD', branch: 'Preparar', name: 'Taquilla', icon: 'Layers', cost: 35, values: [1, 2],
    text: v => (v > 1 ? 'Eliges 1 de 3 cartas antes de salir, y son mejores.' : 'Eliges 1 de 3 cartas antes de salir.') },
  { id: 'IMPLANT_BAY', branch: 'Preparar', name: 'Bahía de Implantes', icon: 'Cpu', cost: 80, values: [2, 3],
    text: v => `Eliges 1 de ${v} implantes antes de salir.` },
  { id: 'STARTING_CREDITS', branch: 'Preparar', name: 'Fondos Reservados', icon: 'Coins', cost: 20, values: [25, 50, 75],
    text: v => `Empiezas con ${v} créditos adicionales.` },
  { id: 'REROLL', branch: 'Preparar', name: 'Segunda Opinión', icon: 'Copy', cost: 30, values: [1, 2, 3],
    text: v => `Puedes cambiar ${plural(v, 'botín de cartas', 'botines de cartas')} por otro en cada incursión.` },
  { id: 'SALVAGE', branch: 'Preparar', name: 'Rescate de Esquirlas', icon: 'Sparkles', cost: 40, values: [15, 30, 45],
    text: v => `Cada incursión rinde un ${v}% más de esquirlas.` }
];

export const LAB_BRANCHES = ['Aguantar', 'Golpear', 'Preparar'] as const;

export interface LabEntry extends MetaUpgrade {
  id: LabId;
  branch: LabUpgrade['branch'];
  /** One sentence per level. */
  levels: string[];
}
export const META_UPGRADES_DATABASE: LabEntry[] = LAB.map(u => ({
  id: u.id, branch: u.branch, name: u.name, icon: u.icon, cost: u.cost, level: 0, maxLevel: u.values.length,
  levels: u.values.map(u.text), description: u.text(u.values[0]), effect: u.text(u.values[0])
}));

const STEP = 0.75;
/** Price of the next level when `owned` levels are already installed. */
export const upgradeCost = (upgrade: { cost: number }, owned: number): number => Math.round(upgrade.cost * (1 + owned * STEP));
export const LAB_TOTAL_COST = META_UPGRADES_DATABASE.reduce((sum, u) => sum + u.levels.reduce((s, _, i) => s + upgradeCost(u, i), 0), 0);

/** The cheapest level still on offer, or null when everything is installed. */
export function nextPurchase(levels: LabLevels = {}): { id: LabId; cost: number } | null {
  return META_UPGRADES_DATABASE.filter(u => (levels[u.id] ?? 0) < u.maxLevel)
    .map(u => ({ id: u.id, cost: upgradeCost(u, levels[u.id] ?? 0) }))
    .sort((a, b) => a.cost - b.cost)[0] ?? null;
}

export type LabLevels = Record<string, number>;
export type LabBonuses = Record<LabId, number>;
/** What a run starts with. Levels beyond the catalogue count as the highest one. */
export function labBonuses(levels: LabLevels = {}): LabBonuses {
  return Object.fromEntries(LAB.map(u => {
    const owned = Math.max(0, Math.min(u.values.length, Math.floor(levels[u.id] || 0)));
    return [u.id, owned > 0 ? u.values[owned - 1] : 0];
  })) as LabBonuses;
}
/** Share of the laboratory already paid for, 0 to 1. */
export function labProgress(levels: LabLevels = {}): number {
  const spent = META_UPGRADES_DATABASE.reduce((sum, u) => {
    let paid = 0;
    for (let i = 0; i < Math.min(u.maxLevel, levels[u.id] || 0); i++) paid += upgradeCost(u, i);
    return sum + paid;
  }, 0);
  return spent / LAB_TOTAL_COST;
}
