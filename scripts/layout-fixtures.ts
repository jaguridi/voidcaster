// Saved games that put every screen in its worst case for layout: the longest
// texts in the game, a full hand, three enemies. layout-audit.mjs opens them.
import fs from 'node:fs';
import { CHARACTER_CLASSES } from '../src/data/classes';
import { CARD_DATABASE, createCardInstance } from '../src/data/cards';
import { IMPLANTS_DATABASE } from '../src/data/implants';
import { TALENTS } from '../src/data/talents';
import { WEAPONS } from '../src/data/weapons';
import { STORY_EVENTS } from '../src/data/events';
import { LOAN_CARDS } from '../src/data/prologue';
import { STORIES, combatRulesFor } from '../src/data/stories';
import { SUBCLASSES, resolveClass } from '../src/data/subclasses';
import { META_UPGRADES_DATABASE } from '../src/data/metaUpgrades';
import { generateFloorChoices } from '../src/data/sectors';
import { getEncounter, instantiateEncounter } from '../src/data/encounters';
import { CombatEngine } from '../src/engine/CombatEngine';
import { createRng } from '../src/engine/rng';
import type { SectorNode } from '../src/types/game';

export interface LayoutFixture { name: string; kind?: 'combat'; save?: unknown; prefs?: Record<string, unknown>; /** Progress between runs: shards, laboratory, finished stories. */ meta?: Record<string, unknown>; /** Buttons to press once loaded, by visible text or CSS selector. */ steps?: string[] }

const longest = <T,>(list: T[], text: (x: T) => string, n: number): T[] => [...list].sort((a, b) => text(b).length - text(a).length).slice(0, n);
const cls = (id: string) => JSON.parse(JSON.stringify(CHARACTER_CLASSES.find(c => c.id === id)!));
const cards = Object.values(CARD_DATABASE);
const deckOf = (ids: string[]) => ids.map(id => createCardInstance(id));

function save(screen: string, extra: Record<string, unknown> = {}, classId = 'CYBER_OPERATIVE') {
  const c = cls(classId);
  return {
    version: 2, screen, classId, selectedClass: c, seed: 4242, sectorId: 1, floor: 2, deck: deckOf([...c.startingDeck, ...longest(cards, x => x.name, 8).map(x => x.baseId)]),
    playerHp: 41, playerMaxHp: c.maxHp, credits: 1245, implants: longest(Object.values(IMPLANTS_DATABASE), i => i.description, 6), corruptionLevel: 3, floorChoices: [], xp: 90, level: 2,
    talents: longest(Object.values(TALENTS), t => t.description, 4), pendingLevelUps: 0, talentChoices: [], storyFlags: {}, alert: 3,
    stats: { damageDealt: 1, cardsPlayed: 1, enemiesDefeated: 1, creditsEarned: 1, turnsTaken: 1, implantsCollected: 0, xpEarned: 0, highestLevel: 2 }, ...extra
  };
}
/** The seeded floor whose shortest card already has the most to say. */
function wordiest(sector: number, floor: number, count?: number): SectorNode[] {
  let best: SectorNode[] = [];
  const size = (n: SectorNode[]) => n.reduce((sum, x) => sum + x.description.length + x.name.length, 0) / Math.max(1, n.length);
  for (let s = 1; s < 260; s++) { const n = generateFloorChoices(sector, floor, createRng(s), 0, {}); if ((!count || n.length === count) && size(n) > size(best)) best = n; }
  return best;
}
const map = (sectorId: number, floor: number, floorChoices: SectorNode[], extra = {}) => save('SECTOR_MAP', { sectorId, floor, floorChoices, ...extra });

function fight(encounterId: string, handSize: number, classId = 'CYBER_OPERATIVE', sectorId = 1, tweak?: (s: ReturnType<CombatEngine['getSnapshot']>['state']) => void) {
  const c = cls(classId);
  const wordy = longest(cards.filter(x => x.type !== 'MALWARE'), x => x.description, 6).map(x => x.baseId);
  const named = longest(cards.filter(x => x.type !== 'MALWARE'), x => x.name, 6).map(x => x.baseId);
  const deck = deckOf([...wordy, ...named, ...c.startingDeck]);
  const engine = new CombatEngine({ silent: true, characterClass: c, deck, enemies: instantiateEncounter(encounterId, 0, createRng(1)), implants: [], talents: [], rules: combatRulesFor(getEncounter(encounterId).sectorId), currentHp: c.maxHp, maxHp: c.maxHp, rng: createRng(7), onStateChange: () => undefined });
  const snap = engine.getSnapshot(), st = snap.state;
  const all = [...st.hand, ...st.drawPile];
  st.hand = all.splice(0, handSize); st.drawPile = all;
  st.playerStatuses = { BURN: 3, VULNERABLE: 2, OVERCLOCK: 4 }; st.playerShield = 18;
  st.enemies.forEach(e => { e.statuses = { ...e.statuses, BURN: 4, CORROSION: 3, WEAK: 1 }; });
  st.turnNumber = 2;
  tweak?.(st);
  const sector = getEncounter(encounterId).sectorId ?? sectorId;
  return save('COMBAT', { sectorId: sector, floor: 3, deck, currentEncounterId: encounterId, activeNodeId: 'n1', combatSnapshot: snap, playerHp: c.maxHp, floorChoices: [{ id: 'n1', floor: 3, type: 'COMBAT', name: 'x', description: 'x', encounterId, isCompleted: false, isAvailable: true, isLocked: false, icon: 'Swords' }] }, classId);
}

// Progress of someone who has finished a story and owns part of the laboratory.
const open = { voidShards: 1240, totalShardsEarned: 3000, completed: { CORE: 1, FOSA: 2 }, upgrades: Object.fromEntries(META_UPGRADES_DATABASE.map((u, i) => [u.id, i % (u.maxLevel + 1)])) };
const echoing = (s: ReturnType<CombatEngine['getSnapshot']>['state']) => { s.echoes = longest(cards.filter(c => c.keywords?.includes('ECHO')), c => c.name, 3).map(c => ({ card: createCardInstance(c.baseId), targetId: null })); s.turnNumber = 4; s.cardsPlayedThisTurn = 3; };
const crushed = (s: ReturnType<CombatEngine['getSnapshot']>['state']) => { s.playerStatuses = { ...s.playerStatuses, PRESSURE: 9 }; s.enemies.forEach(e => { e.statuses = { ...e.statuses, PRESSURE: 8 }; }); };
/** One shot from the weapon ends the fight. */
const dying = (s: ReturnType<CombatEngine['getSnapshot']>['state']) => { s.enemies.forEach(e => { e.hp = 1; e.shield = 0; e.statuses = {}; }); };

const events = Object.values(STORY_EVENTS);
const eventSize = (e: typeof events[number]) => e.description + (e.speakerQuote ?? '') + e.options.map(o => o.text + 'x'.repeat(60)).join('');
const outcome = events.flatMap(e => e.options.flatMap(o => [o.successOutcome, o.failureOutcome].map(r => ({ e, text: r?.storyText ?? '' })))).sort((a, b) => b.text.length - a.text.length)[0];
const shop = { cards: longest(cards.filter(c => c.type !== 'MALWARE'), c => c.description, 5).map(c => createCardInstance(c.baseId)), implants: longest(Object.values(IMPLANTS_DATABASE), i => i.description, 2), weapon: longest(Object.values(WEAPONS), w => w.description, 1)[0], enchantOffers: {} };
const forge = () => save('MERCHANT', { shopInventory: shop, activeNodeId: 'n1', implants: [], floorChoices: wordiest(1, 2) });
const opened = (nodes: SectorNode[]) => nodes.map((n, i) => ({ ...n, exclusiveGroup: undefined, isCompleted: i === 0 }));
const dockSave = (screen: string, floor: number, extra = {}) => save(screen, { sectorId: 0, floor, floorChoices: generateFloorChoices(0, floor, createRng(1), 0, {}), corruptionLevel: 0, credits: 45, implants: [], talents: [], alert: 0, ...extra });

// Every kind of lesson, with the operator that has the most to read.
type Tweak = Parameters<typeof fight>[4];
const lesson = (name: string, encounterId: string, floor: number, steps: string[], tweak?: Tweak, classId = longest(CHARACTER_CLASSES, c => c.passiveDescription, 1)[0].id): LayoutFixture => ({
  name: `guia-${name}`, prefs: { tutorialSeen: false }, steps,
  save: { ...fight(encounterId, 5, classId, 1, s => {
    s.turnNumber = 1; s.cardsPlayedThisTurn = 0; s.playerStatuses = {}; s.playerShield = 0;
    const c = cls(classId), loan = longest(LOAN_CARDS[classId].map(id => CARD_DATABASE[id]), x => x.description, 1)[0].baseId;
    s.hand = deckOf([loan, ...c.startingDeck.slice(0, 2), ...c.startingDeck.slice(-2)]);
    tweak?.(s);
  }), floor }
});
const spent: Tweak = s => { s.energy = 0; };
const NEXT = '.coach-foot .btn';
const lessons = [
  lesson('sector-intencion', 's1_n_patrol', 3, []), lesson('sector-mano', 's1_n_patrol', 3, [NEXT]), lesson('sector-energia', 's1_n_patrol', 3, [NEXT, NEXT]), lesson('sector-turno', 's1_n_patrol', 3, [NEXT, NEXT, NEXT]),
  lesson('muelle-intencion', 's0_n_loader', 1, []), lesson('muelle-ataque', 's0_n_loader', 1, [NEXT]), lesson('muelle-energia', 's0_n_loader', 1, [NEXT], spent),
  lesson('muelle-escudo', 's0_n_loader', 1, [NEXT, NEXT], s => { s.hand = s.hand.filter(c => c.type !== 'ATTACK'); }), lesson('muelle-turno', 's0_n_loader', 1, [NEXT, NEXT], spent),
  lesson('muelle-camuflaje', 's0_n_loader', 1, [NEXT, NEXT], s => { s.energy = 0; s.playerStatuses = { CLOAK: 1 }; }),
  lesson('muelle-arma', 's0_n_loader', 1, ['.coach.act'], s => { s.turnNumber = 2; }, longest(CHARACTER_CLASSES, c => c.weapon.description, 1)[0].id),
  lesson('esclusa-objetivo', 's0_n_airlock', 2, []), lesson('esclusa-prestamo', 's0_n_airlock', 2, ['[data-foe^="DOCK_WELDER"] .foe-body']), lesson('esclusa-pasiva', 's0_n_airlock', 2, ['[data-foe^="DOCK_WELDER"] .foe-body', NEXT]),
  lesson('esclusa-quemadura', 's0_n_airlock', 2, [], s => { s.turnNumber = 2; s.playerStatuses = { BURN: 3 }; }), lesson('esclusa-ficha', 's0_n_airlock', 2, [NEXT], s => { s.turnNumber = 2; s.playerStatuses = { BURN: 3 }; })
];

const fixtures: LayoutFixture[] = [
  { name: 'titulo' },
  { name: 'titulo-continuar', save: map(1, 2, wordiest(1, 2)), steps: ['stay'] },
  ...CHARACTER_CLASSES.map(c => ({ name: `clase-${c.id.toLowerCase()}`, steps: ['Nueva incursión', '.story', c.name] })),
  { name: 'historias-cerradas', steps: ['Nueva incursión'] },
  { name: 'historias', meta: open, steps: ['Nueva incursión'] },
  { name: 'especialidad-cerrada', steps: ['Nueva incursión', '.story', '.specs button:last-child'] },
  ...SUBCLASSES.map((s, i) => ({ name: `especialidad-${s.id.toLowerCase()}`, meta: open, steps: ['Nueva incursión', STORIES[1 + (i % 2)].name, CHARACTER_CLASSES.find(c => c.id === s.classId)!.name, s.name] })),
  { name: 'codice-enemigos', steps: ['Códice'] },
  { name: 'codice-cartas', steps: ['Códice', 'Cartas'] },
  { name: 'codice-reglas', steps: ['Códice', 'Reglas y estados'] },
  { name: 'laboratorio', steps: ['Laboratorio cuántico'] },
  { name: 'laboratorio-a-medias', meta: open, steps: ['Laboratorio cuántico'] },
  { name: 'ajustes', steps: ['Ajustes'] },
  { name: 'muelle-1', save: dockSave('SECTOR_MAP', 1) },
  { name: 'muelle-2', save: dockSave('SECTOR_MAP', 2) },
  { name: 'muelle-prestamo', save: dockSave('REWARD', 1, { cardRewardChoices: shop.cards.slice(0, 3), activeNodeId: 'n1' }) },
  { name: 'mapa-primer-descenso', save: map(1, 1, wordiest(1, 1), { storyFlags: { dockVoice: 'answered' }, alert: 0 }) },
  { name: 'mapa-2-destinos', save: map(1, 2, wordiest(1, 2, 2)) },
  { name: 'mapa-3-destinos', save: map(2, 2, [...wordiest(2, 2, 2), wordiest(2, 3)[0]].map((n, i) => ({ ...n, id: `n${i}` }))) },
  { name: 'mapa-con-pacto', save: map(3, 4, wordiest(3, 4)) },
  { name: 'mapa-explorado', save: map(2, 4, opened(wordiest(2, 4, 2))) },
  { name: 'mapa-jefe', save: map(2, 6, wordiest(2, 6)) },
  ...[11, 21].map(id => ({ name: `mapa-reglas-${id}`, save: map(id, 1, wordiest(id, 1), { alert: 0 }) })),
  ...[11, 12, 21, 22].map(id => ({ name: `mapa-sector-${id}`, save: map(id, 2, wordiest(id, 2)) })),
  ...[12, 22].map(id => ({ name: `mapa-jefe-${id}`, save: map(id, 6, wordiest(id, 6)) })),
  { name: 'pacto', save: map(3, 4, wordiest(3, 4)), steps: ['.node.k-pact'] },
  { name: 'botin-cartas', save: save('REWARD', { cardRewardChoices: shop.cards.slice(0, 3), pendingLevelUps: 1, activeNodeId: 'n1', floorChoices: wordiest(1, 2) }) },
  { name: 'botin-carta-elegida', save: save('REWARD', { cardRewardChoices: longest(cards.filter(c => c.type !== 'MALWARE'), c => c.name, 3).map(c => createCardInstance(c.baseId)), pendingLevelUps: 1, activeNodeId: 'n1', floorChoices: wordiest(1, 2) }), steps: ['.reward-cards .card'] },
  { name: 'botin-implantes', save: save('REWARD', { cardRewardChoices: shop.cards.slice(0, 3), implantRewardChoices: longest(Object.values(IMPLANTS_DATABASE), i => i.description, 3), activeNodeId: 'n1', floorChoices: wordiest(1, 2) }) },
  { name: 'salida-implantes', save: save('REWARD', { floor: 1, cardRewardChoices: shop.cards.slice(0, 3), implantRewardChoices: longest(Object.values(IMPLANTS_DATABASE), i => i.description, 3), floorChoices: wordiest(1, 1), pendingLevelUps: 2 }) },
  { name: 'salida-cartas', save: save('REWARD', { floor: 1, cardRewardChoices: longest(cards.filter(c => c.expansion && c.type !== 'MALWARE'), c => c.name, 3).map(c => createCardInstance(c.baseId)), floorChoices: wordiest(1, 1), pendingLevelUps: 2, lab: { REROLL: 3 } }), steps: ['.reward-cards .card'] },
  { name: 'nivel', save: save('LEVEL_UP', { pendingLevelUps: 2, talentChoices: longest(Object.values(TALENTS), t => t.description, 3), activeNodeId: 'n1', floorChoices: wordiest(1, 2) }) },
  { name: 'descanso', save: save('REST', { activeNodeId: 'n1', floorChoices: wordiest(1, 2) }) },
  { name: 'descanso-calibrar', save: save('REST', { activeNodeId: 'n1', floorChoices: wordiest(1, 2) }), steps: ['Calibrar', '.bench-deck .card'] },
  { name: 'forja-comprar', save: forge() },
  { name: 'forja-mejorar', save: forge(), steps: ['Mejorar', '.bench-deck .card'] },
  { name: 'forja-encantar', save: forge(), steps: ['Encantar', '.bench-deck .card'] },
  { name: 'forja-transformar', save: forge(), steps: ['Transformar', '.bench-deck .card'] },
  { name: 'forja-eliminar', save: forge(), steps: ['Eliminar'] },
  ...longest(events, eventSize, 2).map((e, i) => ({ name: `evento-largo-${i + 1}`, save: save('EVENT', { currentEvent: e, activeNodeId: 'n1', floorChoices: wordiest(1, 2) }) })),
  { name: 'evento-resultado', save: save('EVENT', { currentEvent: outcome.e, eventOutcome: outcome.text, activeNodeId: 'n1', floorChoices: wordiest(1, 2) }) },
  { name: 'mazo', save: map(1, 2, wordiest(1, 2)), steps: ['[aria-label="Ver el mazo"]'] },
  { name: 'implantes', save: map(1, 2, wordiest(1, 2)), steps: ['[aria-label="Ver implantes y talentos"]'] },
  { name: 'combate-5-cartas', kind: 'combat', save: fight('s1_n_patrol', 5) },
  { name: 'combate-7-cartas', kind: 'combat', save: fight('s1_n_swarm', 7) },
  { name: 'combate-sin-energia', kind: 'combat', save: fight('s1_n_cyborg', 7, 'EXO_DREADNOUGHT', 1, s => { s.energy = 0; }) },
  { name: 'combate-jefe-escolta', kind: 'combat', save: fight('s2_boss_malakor', 6, 'NANO_MANCER') },
  ...lessons,
  { name: 'combate-fosa', kind: 'combat', save: fight('s11_n_nest', 7, 'VOID_STALKER', 11, crushed) },
  { name: 'combate-bucle', kind: 'combat', save: fight('s21_n_queue', 7, 'NANO_MANCER', 21, echoing) },
  { name: 'combate-jefe-fosa', kind: 'combat', save: fight('s12_boss_listener', 6, 'EXO_DREADNOUGHT', 12, crushed) },
  { name: 'combate-jefe-bucle', kind: 'combat', save: fight('s22_boss_first', 6, 'CYBER_OPERATIVE', 22, echoing) },
  { name: 'combate-ficha-enemigo', save: fight('s2_boss_malakor', 5), steps: ['.foe-name'] },
  { name: 'combate-registro', save: fight('s1_n_swarm', 5), steps: ['.pile.discard'] },
  { name: 'combate-carta-letal', save: fight('s1_n_patrol', 7, 'CYBER_OPERATIVE', 1, s => { s.playerHp = 2; }), steps: ['.hc [aria-label^="Inyección de Frecuencia"]', '.hc [aria-label^="Inyección de Frecuencia"]', '.ask h2'] },
  { name: 'jefe-presentacion', save: fight('s2_boss_malakor', 5, 'CYBER_OPERATIVE', 2, s => { s.turnNumber = 1; s.cardsPlayedThisTurn = 0; }), steps: ['.boss-intro h2'] },
  { name: 'combate-ganado', save: fight('s1_n_cyborg', 5, 'CYBER_OPERATIVE', 1, dying), steps: ['.weapon', '.spoils-in h2'] },
  { name: 'derrota', save: fight('s1_n_swarm', 5, 'CYBER_OPERATIVE', 1, s => { s.playerHp = 1; s.playerShield = 0; s.playerStatuses = {}; }), steps: ['.end-turn', '.ending h1'] },
  { name: 'victoria', save: fight('s3_boss_singularity', 5, 'CYBER_OPERATIVE', 3, dying), steps: ['.weapon', '.spoils-in .btn', '.ending h1'] },
  { name: 'victoria-fosa', save: fight('s12_boss_listener', 5, 'CYBER_OPERATIVE', 12, dying), steps: ['.weapon', '.spoils-in .btn', '.ending h1'] },
  { name: 'victoria-bucle', meta: open, save: fight('s22_boss_first', 5, 'CYBER_OPERATIVE', 22, dying), steps: ['.weapon', '.spoils-in .btn', '.ending h1'] },
  { name: 'detalle-carta', save: forge(), steps: ['.shop-cards .card.text-l'] }
];

fs.writeFileSync(process.argv[2], JSON.stringify(fixtures));
console.log(`${fixtures.length} pantallas`);
