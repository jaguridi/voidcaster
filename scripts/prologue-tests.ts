// The prologue teaches by asking for real moves, so every lesson must be
// reachable with every class. A pupil that only does what it is told plays both
// dock fights here; the suite also checks that the dock leaks nothing into a run.
import { CHARACTER_CLASSES } from '../src/data/classes';
import { CARD_DATABASE, createCardInstance } from '../src/data/cards';
import { SECTORS, canLeaveFloor, generateFloorChoices, sectorById } from '../src/data/sectors';
import { getEncountersForSector, instantiateEncounter } from '../src/data/encounters';
import { STORY_EVENTS } from '../src/data/events';
import { describeOutcome } from '../src/data/eventText';
import {
  BASIC_GUIDE, DOCK_GUIDE, GuideStep, GuideView, LOAN_CARDS, LOCK_GUIDE, PROLOGUE_FLOORS, PROLOGUE_SECTOR_ID,
  advanceGuide, dockLine, enterGuide, getDockNote, guideFor, prologueOpening
} from '../src/data/prologue';
import { CombatEngine } from '../src/engine/CombatEngine';
import { createRng, hashSeed } from '../src/engine/rng';

let pass = 0, fail = 0;
const ok = (name: string, good: boolean, detail = '') => { if (good) pass++; else { fail++; console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`); } };
// Enemy actions are paced with timers; here they run at once.
const queue: Array<() => void> = [];
(globalThis as any).setTimeout = (fn: () => void) => { queue.push(fn); return queue.length; };
(globalThis as any).clearTimeout = () => {};
const settle = () => { for (let i = 0; queue.length && i < 500; i++) queue.shift()!(); };

interface Lesson { seen: string[]; turns: number; hp: number; result: string | null; firstHand: string[] }
function takeLesson(classId: string, floor: number, loan: string | null, seed: number, obey = true): Lesson {
  const cls = CHARACTER_CLASSES.find(c => c.id === classId)!;
  const deck = [...cls.startingDeck, ...(loan ? [loan] : [])].map(id => createCardInstance(id));
  const encounter = floor === 1 ? 's0_n_loader' : 's0_n_airlock';
  const engine = new CombatEngine({
    silent: true, characterClass: cls, deck, enemies: instantiateEncounter(encounter, 0, createRng(1)), implants: [], talents: [],
    currentHp: cls.maxHp, maxHp: cls.maxHp, rng: createRng(hashSeed(seed, classId, floor)), opening: prologueOpening(classId, floor, deck), onStateChange: () => undefined
  });
  const view = (): GuideView => ({ state: { ...engine.getState() }, intents: engine.getIntentPreviews(), canPlay: c => engine.canPlayCard(c), weaponReady: engine.canUseWeapon() });
  const script: GuideStep[] = guideFor(PROLOGUE_SECTOR_ID, floor);
  const firstHand = engine.getState().hand.map(c => c.baseId);
  const seen: string[] = [];
  let pos = enterGuide(script, 0, view());
  const state = () => engine.getState();
  const attack = () => state().hand.find(c => c.type === 'ATTACK' && engine.canPlayCard(c));
  const shield = () => state().hand.filter(c => (c.shield ?? 0) > 0 && c.type !== 'ATTACK' && engine.canPlayCard(c)).sort((a, b) => (b.shield ?? 0) - (a.shield ?? 0))[0];
  const weakest = () => [...state().enemies].sort((a, b) => a.hp - b.hp)[0]?.instanceId;
  for (let guard = 0; guard < 200 && !state().isCombatOver; guard++) {
    const step = pos.from ? script[pos.index] : undefined;
    if (step && obey) {
      if (seen[seen.length - 1] !== step.id) {
        seen.push(step.id);
        const v = view();
        for (const part of [step.title, step.text, step.at]) {
          const text = typeof part === 'function' ? part(v) : part;
          ok(`${classId} ${step.id}: text is complete`, !!text && !/undefined|NaN/.test(text), text);
        }
      }
      if (!step.goal) { pos = enterGuide(script, pos.index + 1, view()); continue; }
      const before = pos;
      if (step.id === 'attack') engine.playCard(attack()!.id, weakest());
      else if (step.id === 'cover') engine.playCard(shield().id);
      else if (step.id === 'weapon') engine.useWeapon(weakest());
      else if (step.id === 'target') engine.selectTarget('DOCK_WELDER#1');
      else if (step.id === 'end') { engine.endTurn(); settle(); }
      pos = advanceGuide(script, pos, view());
      ok(`${classId} ${step.id}: doing it moves the lesson on`, pos !== before);
      continue;
    }
    const threatened = engine.getIntentPreviews().some(p => p.type === 'ATTACK' && p.hpLoss > 0);
    const card = (threatened && !state().playerShield ? shield() : undefined) ?? attack();
    if (card) engine.playCard(card.id, weakest());
    else if (engine.canUseWeapon()) engine.useWeapon(weakest());
    else { engine.endTurn(); settle(); }
    pos = advanceGuide(script, pos, view());
  }
  return { seen, turns: state().turnNumber, hp: state().playerHp, result: state().result, firstHand };
}

const base = (script: GuideStep[], ...optional: string[]) => script.map(s => s.id).filter(id => !optional.includes(id));
for (const cls of CHARACTER_CLASSES) {
  const cyber = cls.id === 'CYBER_OPERATIVE';
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const a = takeLesson(cls.id, 1, null, seed);
    const want = base(DOCK_GUIDE, cyber ? 'cover' : 'cloak', 'finish');
    ok(`${cls.id} dock: every lesson plays in order`, want.every((id, i) => a.seen[i] === id), a.seen.join(' '));
    ok(`${cls.id} dock: won in 2 to 5 turns without danger`, a.result === 'VICTORY' && a.turns >= 2 && a.turns <= 5 && a.hp > cls.maxHp * .6, `${a.result} t${a.turns} hp${a.hp}/${cls.maxHp}`);
    for (const loan of LOAN_CARDS[cls.id]) {
      const b = takeLesson(cls.id, 2, loan, seed);
      ok(`${cls.id} airlock: every first-turn lesson plays`, base(LOCK_GUIDE, 'burn', 'dossier').every((id, i) => b.seen[i] === id), b.seen.join(' '));
      ok(`${cls.id} airlock: the loan is in the first hand`, b.firstHand.includes(loan), b.firstHand.join(' '));
      ok(`${cls.id} airlock: won without danger`, b.result === 'VICTORY' && b.turns <= 7 && b.hp > cls.maxHp * .5, `${loan} ${b.result} t${b.turns} hp${b.hp}/${cls.maxHp}`);
    }
    // Someone who ignores the voice must not get stuck either.
    ok(`${cls.id} dock: also winnable without following it`, takeLesson(cls.id, 1, null, seed, false).result === 'VICTORY');
  }
  const burn = [1, 2, 3, 4, 5, 6].map(seed => takeLesson(cls.id, 2, LOAN_CARDS[cls.id][1], seed)).filter(l => l.seen.includes('burn')).length;
  console.log(`  ${cls.name}: muelle ${takeLesson(cls.id, 1, null, 1).turns} turnos, esclusa ${takeLesson(cls.id, 2, LOAN_CARDS[cls.id][0], 1).turns} turnos, lección de Quemadura en ${burn} de 6`);
  ok(`${cls.id}: loans exist and are not starters`, LOAN_CARDS[cls.id].every(id => CARD_DATABASE[id] && !cls.startingDeck.includes(id)));
  ok(`${cls.id}: loans cover attack and defence`, CARD_DATABASE[LOAN_CARDS[cls.id][0]].type !== 'MALWARE' && (CARD_DATABASE[LOAN_CARDS[cls.id][1]].shield ?? 0) > 0);
}

// A player who acts out of order is never trapped in a lesson.
{
  const step = DOCK_GUIDE.findIndex(s => s.id === 'cover');
  const cls = CHARACTER_CLASSES[1];
  const engine = new CombatEngine({ silent: true, characterClass: cls, deck: cls.startingDeck.map(id => createCardInstance(id)), enemies: instantiateEncounter('s0_n_loader', 0, createRng(1)), implants: [], talents: [], currentHp: 90, maxHp: 90, rng: createRng(9), onStateChange: () => undefined });
  const view = (): GuideView => ({ state: { ...engine.getState() }, intents: engine.getIntentPreviews(), canPlay: c => engine.canPlayCard(c), weaponReady: engine.canUseWeapon() });
  const at = enterGuide(DOCK_GUIDE, step, view());
  engine.endTurn(); settle();
  const next = DOCK_GUIDE[advanceGuide(DOCK_GUIDE, at, view()).index];
  ok('ending the turn early drops the lessons of that turn', next.turn === 2, next.id);
}

// The dock stays out of the run.
ok('the run still has three sectors', SECTORS.length === 3 && SECTORS.every(s => s.id !== PROLOGUE_SECTOR_ID));
ok('no sector draws a dock fight', [1, 2, 3].every(s => (['NORMAL', 'ELITE', 'BOSS'] as const).every(t => getEncountersForSector(s, t).every(e => e.sectorId === s))));
ok('the dock lasts what its map says', sectorById(PROLOGUE_SECTOR_ID).totalFloors === PROLOGUE_FLOORS);
for (let floor = 1; floor <= PROLOGUE_FLOORS; floor++) {
  const nodes = generateFloorChoices(PROLOGUE_SECTOR_ID, floor, createRng(5), 5);
  ok(`stop ${floor}: has destinations and a voice`, nodes.length > 0 && !!dockLine(floor, false).voice && !!dockLine(floor, false).hint);
  ok(`stop ${floor}: resting is not enough to leave`, !canLeaveFloor(PROLOGUE_SECTOR_ID, nodes.map(n => ({ ...n, isCompleted: n.type === 'REST' }))));
  ok(`stop ${floor}: can be left once done`, canLeaveFloor(PROLOGUE_SECTOR_ID, nodes.map(n => ({ ...n, isCompleted: n.type !== 'REST' }))));
}
for (const option of STORY_EVENTS.DOCK_CONTROL.options) {
  ok(`${option.id}: only the story changes`, describeOutcome(option.successOutcome).every(p => p.tone === 'flat') && Object.keys(option.successOutcome.setFlags ?? {}).join() === 'dockVoice');
  for (const boss of [undefined, 's3_boss_choir']) ok(`${option.id}: the ending remembers it`, !!getDockNote(option.successOutcome.setFlags!, boss));
}
ok('runs without prologue get no note', getDockNote({}) === null);
ok('the short guide still has its four pointers', BASIC_GUIDE.length === 4 && guideFor(1, 1) === BASIC_GUIDE);

console.log(`Prologue: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
