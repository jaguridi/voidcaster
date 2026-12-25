import type { Card, CyberwareImplant, StatusEffectType, Talent, Weapon } from '../types/game';
import { createRng, hashSeed } from '../engine/rng';

export type CardTag = 'ATTACK' | 'PROTOCOL' | 'DEPLOYABLE' | 'SHIELD' | 'SACRIFICE' | 'PURGE' | 'BURN' | 'CORROSION' | 'SHOCK' | 'MULTIHIT' | 'AREA' | 'SIPHON' | 'PRESSURE' | 'ECHO';
export const TAG_LABELS: Record<CardTag, string> = {
  ATTACK: 'Ataque', PROTOCOL: 'Protocolo', DEPLOYABLE: 'Dron', SHIELD: 'Escudo',
  SACRIFICE: 'Sacrificio', PURGE: 'Purga', BURN: 'Quemadura', CORROSION: 'Corrosión',
  SHOCK: 'EMP', MULTIHIT: 'Ráfaga', AREA: 'Área', SIPHON: 'Sifón', PRESSURE: 'Presión', ECHO: 'Eco'
};
/** One vocabulary for rules, build inspection and reward recommendations. */
export function cardTags(card: Card): CardTag[] {
  if (card.type === 'MALWARE') return [];
  const tags = new Set<CardTag>();
  if (card.type === 'ATTACK' || card.type === 'PROTOCOL' || card.type === 'DEPLOYABLE') tags.add(card.type);
  if (card.shield) tags.add('SHIELD');
  if ((card.heal ?? 0) < 0) tags.add('SACRIFICE');
  if ((card.hits ?? 1) > 1) tags.add('MULTIHIT');
  if (card.target === 'ALL_ENEMIES') tags.add('AREA');
  for (const tag of ['PURGE', 'SIPHON', 'ECHO'] as const) if (card.keywords?.includes(tag)) tags.add(tag);
  const statuses = [...(card.statusesApplied ?? []), ...(card.deployable?.targetStatusPerTurn ? [card.deployable.targetStatusPerTurn] : [])];
  for (const st of statuses) if (st.type === 'BURN' || st.type === 'CORROSION' || st.type === 'SHOCK' || st.type === 'PRESSURE') tags.add(st.type);
  return [...tags];
}

export type ResonanceEffect =
  | { kind: 'DAMAGE'; value: number; all?: boolean; pierce?: boolean }
  | { kind: 'STATUS'; type: StatusEffectType; value: number; self?: boolean; all?: boolean }
  | { kind: 'SHIELD' | 'DRAW' | 'ENERGY' | 'EXTEND_DRONES' | 'SPREAD_CORROSION'; value: number };
export interface ResonanceRule {
  event: 'CARD_PLAY' | 'KILL';
  tag?: CardTag;
  targetStatus?: StatusEffectType;
  attackNumber?: number;
  limitPerTurn: number;
  effects: ResonanceEffect[];
}
export interface Resonance extends CyberwareImplant {
  resonanceRules: ResonanceRule[];
  buildTags: CardTag[];
  whisper: string;
}
const make = (id: string, name: string, description: string, buildTags: CardTag[], whisper: string, rule: ResonanceRule): Resonance => ({
  id, name, description, buildTags, whisper, resonanceRules: [rule], rarity: 'LEGENDARY', icon: 'Orbit', effectId: 'RESONANCE', trigger: 'ON_CARD_PLAY'
});
export const RESONANCES: Resonance[] = [
  make('ECHO_LENS', 'Lente de repetición', 'Tu segundo ataque del turno dispara un eco de 5 de daño al objetivo. Una vez por turno.', ['ATTACK', 'MULTIHIT'], 'La segunda detonación ocurrió antes de apretar el gatillo.', { event: 'CARD_PLAY', tag: 'ATTACK', attackNumber: 2, limitPerTurn: 1, effects: [{ kind: 'DAMAGE', value: 5 }] }),
  make('ASH_CONVERTER', 'Intercambiador de ceniza', 'Al jugar una carta de escudo contra un objetivo con Quemadura, aplica 3 de Quemadura a todos. Una vez por turno.', ['SHIELD', 'BURN'], 'El disipador absorbe calor de una estrella que aún no existe.', { event: 'CARD_PLAY', tag: 'SHIELD', targetStatus: 'BURN', limitPerTurn: 1, effects: [{ kind: 'STATUS', type: 'BURN', value: 3, all: true }] }),
  make('CHOIR_BUS', 'Bus del coro', 'Tu primer despliegue de cada turno prolonga todos tus drones 1 turno (máximo 6) y otorga 1 Enfoque para el turno siguiente.', ['DEPLOYABLE'], 'Todos los drones repiten la misma respiración.', { event: 'CARD_PLAY', tag: 'DEPLOYABLE', limitPerTurn: 1, effects: [{ kind: 'EXTEND_DRONES', value: 1 }, { kind: 'STATUS', type: 'FOCUS', value: 1, self: true }] }),
  make('RED_CAPACITOR', 'Condensador hemático', 'Después de pagar el sacrificio de una carta, roba 1 y recupera 1 energía. Una vez por turno; no te salva de un coste letal.', ['SACRIFICE', 'SIPHON'], 'El conector tiene pulso. Reconoce el tuyo.', { event: 'CARD_PLAY', tag: 'SACRIFICE', limitPerTurn: 1, effects: [{ kind: 'DRAW', value: 1 }, { kind: 'ENERGY', value: 1 }] }),
  make('ROT_RELAY', 'Relé de extinción', 'Al eliminar un objetivo corroído, transmite su Corrosión restante a todos los supervivientes, hasta 8 por objetivo. Dos activaciones por turno.', ['CORROSION', 'AREA'], 'Los nanitos dejan de replicarse. Empiezan a recordar.', { event: 'KILL', targetStatus: 'CORROSION', limitPerTurn: 2, effects: [{ kind: 'SPREAD_CORROSION', value: 8 }] }),
  make('PRISM_ARRAY', 'Prisma de interferencia', 'Al jugar un protocolo contra un objetivo con EMP, inflige 4 de daño perforante a todos. Una vez por turno.', ['PROTOCOL', 'SHOCK'], 'La señal se bifurca. Una de las voces te llama por tu nombre.', { event: 'CARD_PLAY', tag: 'PROTOCOL', targetStatus: 'SHOCK', limitPerTurn: 1, effects: [{ kind: 'DAMAGE', value: 4, all: true, pierce: true }] }),
  make('NULL_ARCHIVE', 'Archivo ausente', 'Purgar una carta jugable concede 5 de Sobrecarga y 3 de escudo. Una vez por turno; purgar malware no activa el archivo.', ['PURGE', 'ATTACK'], 'El archivo está vacío. Ocupa seis toneladas.', { event: 'CARD_PLAY', tag: 'PURGE', limitPerTurn: 1, effects: [{ kind: 'STATUS', type: 'OVERCLOCK', value: 5, self: true }, { kind: 'SHIELD', value: 3 }] })
];

export const EXPOSURE_COSTS = [
  'Sin contacto. No hay amenazas del Vacío adicionales.',
  'En cada combate, el primer enemigo comienza con 1 Camuflaje: esquiva un impacto. Los estados y el daño continuo siguen funcionando.',
  'Además, al comenzar los turnos 3, 6, 9… se añade una Alerta de Sobrecalentamiento al descarte. Si llega a tu mano, paga 1 energía para purgarla o recibe 2 de Quemadura al terminar el turno.',
  'Además, cada cambio de fase de un jefe devuelve 1 Camuflaje al jefe. Rompe su cobertura con un impacto antes de tu ataque decisivo.'
];
export function getExposure(flags: Record<string, boolean | number | string>): number {
  return Math.max(0, Math.min(3, Number(flags.voidExposure) || 0));
}
export interface ResonanceLoadout {
  deck: Card[];
  weapon?: Weapon | null;
  talents?: Talent[];
  implants?: CyberwareImplant[];
}

/** Structural readiness, not a promise that the next hand has the energy or target. */
export function analyzeResonance(resonance: Resonance, loadout: ResonanceLoadout) {
  const count = (tag: string) => loadout.deck.filter(c => cardTags(c).some(t => t === tag)).length;
  const rules = resonance.resonanceRules.map(rule => {
    const triggers = rule.tag ? count(rule.tag) : 0;
    const requiredTriggers = rule.attackNumber ?? (rule.tag ? 1 : 0);
    const cardSources = rule.targetStatus ? count(rule.targetStatus) : 0;
    const weaponSource = !!rule.targetStatus && loadout.weapon?.statusType === rule.targetStatus && (loadout.weapon.statusValue ?? 0) > 0;
    // Amplifiers and spread talents cannot create their prerequisite status.
    const supportIds = rule.targetStatus === 'BURN' ? ['BURN_AMPLIFY', 'BURN_TO_SHIELD']
      : rule.targetStatus === 'CORROSION' ? ['CORROSION_AMPLIFY', 'CORROSION_SPREAD']
      : rule.targetStatus === 'SHOCK' ? ['BOOST_EMP'] : rule.tag === 'SACRIFICE' ? ['SACRIFICE_DISCOUNT', 'SACRIFICE_OVERCLOCK'] : [];
    const support = [...(loadout.talents ?? []), ...(loadout.implants ?? [])].filter(i => supportIds.includes(i.effectId));
    return { rule, triggers, requiredTriggers, cardSources, weaponSource, support,
      ready: triggers >= requiredTriggers && (!rule.targetStatus || cardSources > 0 || weaponSource) };
  });
  return { ready: rules.some(r => r.ready), rules };
}

export function pactOffers(seed: number, sector: number, owned: string[], loadout?: ResonanceLoadout, frozenIds?: string[]): Resonance[] {
  const pool = RESONANCES.filter(r => !owned.includes(r.id));
  if (frozenIds) return [...new Set(frozenIds)].flatMap(id => pool.filter(r => r.id === id)).slice(0, 2);
  const shuffled = createRng(hashSeed(seed, sector, 'forbidden-pact')).shuffle(pool);
  if (!loadout) return shuffled.slice(0, 2); // Historical experiment/control.
  const ready = shuffled.filter(r => analyzeResonance(r, loadout).ready);
  if (!ready.length) return shuffled.slice(0, 2);
  const first = ready[0];
  const second = shuffled.find(r => r.id !== first.id && !analyzeResonance(r, loadout).ready)
    ?? shuffled.find(r => r.id !== first.id);
  return second ? [first, second] : [first];
}
export function matchingResonances(card: Card, implants: CyberwareImplant[]): Resonance[] {
  const tags = cardTags(card);
  return implants.filter((i): i is Resonance => !!i.resonanceRules && RESONANCES.some(r => r.id === i.id))
    .filter(r => r.buildTags.some(t => tags.includes(t)));
}

/** Trigger prerequisites, separate from tags that merely benefit from an effect. */
export function resonanceReadiness(resonance: Resonance, deckOrLoadout: Card[] | ResonanceLoadout): string {
  const loadout = Array.isArray(deckOrLoadout) ? { deck: deckOrLoadout } : deckOrLoadout;
  const label = (tag: string) => TAG_LABELS[tag as CardTag] ?? tag;
  return analyzeResonance(resonance, loadout).rules.map(({ rule, triggers, cardSources, weaponSource, support }) => {
    const parts: string[] = [];
    if (rule.tag) {
      const n = triggers;
      parts.push(`Activadores: ${label(rule.tag)} ${n}.`);
      if (!n) parts.push(`Necesitas una carta con ${label(rule.tag)}.`);
    }
    if (rule.targetStatus) {
      const n = cardSources;
      parts.push(`Fuentes en cartas de ${label(rule.targetStatus)}: ${n}.`);
      if (weaponSource) parts.push(`Tu arma ${loadout.weapon!.name} también lo aplica.`);
      if (!n && !weaponSource) parts.push('Necesitas aplicar ese estado por otra vía o adquirir una fuente.');
    }
    if (support.length) parts.push(`Apoyos: ${support.map(i => i.name).join(', ')}; no sustituyen al activador.`);
    if (rule.event === 'KILL') parts.push('Se activa al eliminar al objetivo con ese estado.');
    if (rule.attackNumber) parts.push(`Requiere jugar ${rule.attackNumber} ataques en el mismo turno.`);
    return parts.join(' ');
  }).join(' ');
}

export function exposureEpilogue(exposure: number): string {
  return [
    'El registro de salida contiene una sola firma: la tuya. Por primera vez desde el abordaje, la radio guarda silencio.',
    'Sellaste la brecha. El implante sigue escuchando. Cada noche transmite una coordenada unos segundos antes de que sueñes con ella.',
    'La nave te reconoce como tripulante y como carga. En el registro biométrico aparecen dos pulsos. Ambos se aceleran cuando miras las estrellas.',
    'La singularidad se cierra detrás de ti. En todas las pantallas de la flota aparece tu rostro. Sonríe antes de que tú lo hagas.'
  ][Math.max(0, Math.min(3, exposure))];
}
