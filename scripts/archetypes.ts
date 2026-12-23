// Deck archetypes for the simulator: what a player who commits to a plan would draft.
// `fit` grades a card for the plan (2 = the plan itself, 1 = helps it, 0 = off-plan). Everything is
// read from card data, so a rebalanced or new card is picked up without touching this file.
import { cardTags } from '../src/data/resonances';
import type { Card, StatusEffectType } from '../src/types/game';

export interface Archetype {
  id: string;
  label: string;
  /** null = every class can try it. */
  classId: string | null;
  fit: (card: Card) => 0 | 1 | 2;
  /** Talent and implant effect ids the plan wants first. */
  wants: string[];
  weapons: string[];
  /** Preferred deck size; the default is the simulator's cap. */
  maxDeck?: number;
  mode?: 'random' | 'none';
}

const has = (c: Card, type: StatusEffectType) => (c.statusesApplied ?? []).some(s => s.type === type) || c.deployable?.targetStatusPerTurn?.type === type;
const self = (c: Card, type: StatusEffectType) => (c.selfStatusesApplied ?? []).some(s => s.type === type);
const tag = (c: Card, t: string) => cardTags(c).some(x => x === t);
const kw = (c: Card, k: string) => !!c.keywords?.some(x => x === k);
const engine = (c: Card) => (c.drawCards ?? 0) >= 2 || (c.energyGain ?? 0) > 0;
const grade = (core: boolean, help: boolean): 0 | 1 | 2 => (core ? 2 : help ? 1 : 0);

export const ARCHETYPES: Archetype[] = [
  { id: 'balanced', label: 'Equilibrado', classId: null, fit: () => 1, wants: [], weapons: [] },
  { id: 'thin', label: 'Mazo fino', classId: null, fit: c => grade(false, true), wants: ['DRAW_UP'], weapons: [], maxDeck: 8 },
  { id: 'random', label: 'Control: al azar', classId: null, fit: () => 1, wants: [], weapons: [], mode: 'random' },
  { id: 'none', label: 'Control: sin cartas', classId: null, fit: () => 1, wants: [], weapons: [], mode: 'none' },

  { id: 'pierce', label: 'Francotirador', classId: 'CYBER_OPERATIVE',
    fit: c => grade(kw(c, 'PIERCE') || kw(c, 'EXECUTE') || c.conditionalBonus?.condition === 'TARGET_SHIELDED', has(c, 'VULNERABLE') || engine(c)),
    wants: ['PIERCE_APPLY_WEAK', 'EXECUTE_THRESHOLD_UP', 'VULNERABLE_BONUS_DAMAGE'], weapons: ['RAILGUN_SNIPER'] },
  { id: 'stealth', label: 'Sigilo', classId: 'CYBER_OPERATIVE',
    fit: c => grade(self(c, 'CLOAK'), has(c, 'WEAK') || !!c.shield || engine(c)),
    wants: ['EVADE_DRAW', 'KILL_CLOAK', 'EMERGENCY_CLOAK'], weapons: [] },
  { id: 'volley', label: 'Ráfagas', classId: 'CYBER_OPERATIVE',
    fit: c => grade((c.type === 'ATTACK' && c.energyCost <= 1) || tag(c, 'MULTIHIT') || kw(c, 'COMBO'), has(c, 'VULNERABLE') || engine(c) || self(c, 'OVERCLOCK')),
    wants: ['VULNERABLE_BONUS_DAMAGE', 'FIRST_ATTACK_DISCOUNT', 'DRAW_UP'], weapons: ['GAUSS_SIDEARM'] },

  { id: 'burn', label: 'Quemadura', classId: 'EXO_DREADNOUGHT',
    fit: c => grade(has(c, 'BURN') || c.conditionalBonus?.condition === 'TARGET_BURNING', !!c.shield || engine(c)),
    wants: ['BURN_AMPLIFY', 'BURN_TO_SHIELD'], weapons: ['PLASMA_CLAYMORE'] },
  { id: 'fortress', label: 'Fortaleza', classId: 'EXO_DREADNOUGHT',
    fit: c => grade((c.shield ?? 0) >= 8 || self(c, 'THORNS'), !!c.shield || self(c, 'OVERCLOCK') || has(c, 'BURN')),
    wants: ['SHIELD_CARD_BONUS', 'SHIELDED_THORNS', 'SHIELD_RETENTION', 'START_SHIELD'], weapons: ['PLASMA_CLAYMORE'] },
  { id: 'heavy', label: 'Golpe pesado', classId: 'EXO_DREADNOUGHT',
    fit: c => grade((c.type === 'ATTACK' && c.energyCost >= 2) || self(c, 'OVERCLOCK'), engine(c) || has(c, 'VULNERABLE')),
    wants: ['HP_DAMAGE_OVERCLOCK', 'FIRST_ATTACK_DISCOUNT', 'FIRST_CARD_DISCOUNT', 'MAX_ENERGY_UP'], weapons: ['RAILGUN_SNIPER'] },

  { id: 'corrosion', label: 'Corrosión', classId: 'NANO_MANCER',
    fit: c => grade(has(c, 'CORROSION'), c.type === 'PROTOCOL' || c.type === 'DEPLOYABLE'),
    wants: ['CORROSION_AMPLIFY', 'CORROSION_SPREAD', 'PROTOCOL_DRAW'], weapons: ['NANITE_INJECTOR'] },
  { id: 'drones', label: 'Drones', classId: 'NANO_MANCER',
    fit: c => grade(c.type === 'DEPLOYABLE', !!c.shield || engine(c) || has(c, 'CORROSION')),
    wants: ['PROTOCOL_DRAW', 'REGEN_START', 'SHIELD_RETENTION'], weapons: ['NANITE_INJECTOR'] },
  { id: 'emp', label: 'Pulso EMP', classId: 'NANO_MANCER',
    fit: c => grade(has(c, 'SHOCK') || has(c, 'STUN'), c.type === 'ATTACK' || engine(c) || has(c, 'WEAK')),
    wants: ['BOOST_EMP', 'PROTOCOL_DRAW'], weapons: ['TESLA_DISRUPTOR'] },

  { id: 'siphon', label: 'Sifón', classId: 'VOID_STALKER',
    fit: c => grade(kw(c, 'SIPHON'), (c.type === 'ATTACK' && c.energyType === 'VOID') || has(c, 'VULNERABLE') || engine(c)),
    wants: ['SIPHON_AMPLIFY', 'SIPHON_BONUS'], weapons: ['VOID_HARVESTER'] },
  { id: 'sacrifice', label: 'Sacrificio', classId: 'VOID_STALKER',
    fit: c => grade((c.heal ?? 0) < 0, kw(c, 'SIPHON') || (c.heal ?? 0) > 0 || self(c, 'OVERCLOCK')),
    wants: ['SACRIFICE_DISCOUNT', 'SACRIFICE_OVERCLOCK', 'LOW_HP_ENERGY'], weapons: ['VOID_HARVESTER'] },
  { id: 'gravity', label: 'Gravedad', classId: 'VOID_STALKER',
    fit: c => grade(c.energyType === 'VOID' && c.type === 'ATTACK' && c.energyCost >= 2, has(c, 'WEAK') || has(c, 'VULNERABLE') || !!c.shield || engine(c)),
    wants: ['FIRST_ATTACK_DISCOUNT', 'FIRST_CARD_DISCOUNT', 'MAX_ENERGY_UP'], weapons: ['VOID_HARVESTER'] },
];

export const archetypesFor = (classId: string) => ARCHETYPES.filter(a => !a.classId || a.classId === classId);

/** Multiplies the generic card value: committing to a plan means passing on good off-plan cards. */
export function archetypeFactor(a: Archetype, card: Card): number {
  if (card.type === 'MALWARE' || a.id === 'balanced' || a.id === 'thin' || a.mode) return 1;
  return [0.6, 1.1, 1.9][a.fit(card)];
}
