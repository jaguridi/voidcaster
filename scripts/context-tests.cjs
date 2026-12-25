// Controller regression harness. Uses deterministic hooks; browser smoke tests cover real React rendering.
const esbuild = require('esbuild');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const Module = require('node:module');
const root = path.resolve(__dirname, '..');
fs.mkdirSync(path.join(root, '.cache'), { recursive: true });
const output = path.join(root, '.cache', 'context-tests.bundle.cjs');
esbuild.buildSync({ entryPoints: [path.join(root, 'src/engine/GameContext.tsx')], outfile: output, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react/jsx-runtime'], define: { 'import.meta.env.DEV': 'false' } });
const storage = new Map();
global.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
global.requestAnimationFrame = () => 0;
global.cancelAnimationFrame = () => {};
let hooks = [], cursor = 0, effects = [], dirty = false;
const react = {
  createContext: () => ({ Provider: 'Provider' }), useContext: () => undefined,
  useState(initial) { const i = cursor++; if (!hooks[i]) hooks[i] = { value: typeof initial === 'function' ? initial() : initial }; return [hooks[i].value, next => { const value = typeof next === 'function' ? next(hooks[i].value) : next; if (!Object.is(value, hooks[i].value)) dirty = true; hooks[i].value = value; }]; },
  useRef(initial) { const i = cursor++; if (!hooks[i]) hooks[i] = { current: initial }; return hooks[i]; },
  useEffect(effect, deps) { const i = cursor++; const old = hooks[i]; if (!old || !deps || deps.some((d, n) => !Object.is(d, old.deps[n]))) { hooks[i] = { deps }; effects.push(effect); } }
};
const originalLoad = Module._load;
Module._load = function(name, ...rest) { if (name === 'react') return react; if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }; return originalLoad.call(this, name, ...rest); };
let GameProvider;
try { ({ GameProvider } = require(output)); } finally { Module._load = originalLoad; }
let value;
function render() { let n = 0; do { if (++n > 20) throw new Error('Render loop'); cursor = 0; effects = []; dirty = false; value = GameProvider({ children: null }).props.value; for (const effect of effects) effect(); } while (dirty); return value; }
function mount() { value?.combatEngine?.dispose(); hooks = []; return render(); }
function save() { return JSON.parse(storage.get('voidcaster_saved_run_v2')); }
function restoreFixture(patch) { const s = { ...save(), ...patch }; storage.set('voidcaster_saved_run_v2', JSON.stringify(s)); mount().resumeSavedRun(); return render(); }
let pass = 0;
function test(name, run) { run(); pass++; console.log(`PASS ${name}`); }
mount();
test('Actions outside their screen do not grant cards, talents or free upgrades', () => {
  value.startRun('CYBER_OPERATIVE', 0, 99); render(); const before = value.deck.length;
  assert.equal(value.upgradeCardInDeck(value.deck[0].id, true), false);
  value.claimCardReward(value.deck[0]); value.chooseTalent('MAX_HP_UP'); render(); assert.equal(value.deck.length, before);
});
test('First visible pact offers stay frozen across deck changes and reload', () => {
  restoreFixture({ floor: 3, floorChoices: [], activeNodeId: null, combatSnapshot: null, screen: 'SECTOR_MAP' });
  const ids = value.pactChoices.map(r => r.id);
  assert.equal(save().storyFlags.pactOffersSector1, ids.join(','));
  restoreFixture({ deck: [{ ...value.deck[0], keywords: ['PURGE'] }] });
  assert.deepEqual(value.pactChoices.map(r => r.id), ids);
  mount().resumeSavedRun(); render(); assert.deepEqual(value.pactChoices.map(r => r.id), ids);
});
test('Pacts are saved, have one choice per sector and survive remount', () => {
  restoreFixture({ floor: 3, floorChoices: [], activeNodeId: null, combatSnapshot: null, screen: 'SECTOR_MAP' });
  const offered = value.pactChoices[0]; assert.ok(offered); value.resolvePact(offered.id); value.resolvePact(offered.id); render();
  assert.equal(value.voidExposure, 1); assert.equal(value.implants.filter(i => i.id === offered.id).length, 1);
  mount().resumeSavedRun(); render(); assert.equal(value.voidExposure, 1); assert.equal(value.pactChoices.length, 0);
});
test('Declining a pact is persisted without granting exposure', () => {
  restoreFixture({ sectorId: 2, floor: 3, screen: 'SECTOR_MAP', floorChoices: [], activeNodeId: null });
  value.resolvePact(null); render(); assert.equal(value.voidExposure, 1); assert.equal(save().storyFlags.pactSector2, true);
});
test('A free rest upgrade cannot be repeated after reloading', () => {
  restoreFixture({ screen: 'REST', restActionTaken: false, combatSnapshot: null });
  const card = value.deck[0]; assert.equal(value.upgradeCardInDeck(card.id, true), true); render(); assert.equal(save().restActionTaken, true);
  mount().resumeSavedRun(); render(); assert.equal(value.upgradeCardInDeck(card.id, true), false);
});
test('Reward double activation grants exactly one card', () => {
  const reward = { ...value.deck[0], id: 'REWARD#999' };
  restoreFixture({ screen: 'REWARD', cardRewardChoices: [reward], implantRewardChoices: [], pendingLevelUps: 0, activeNodeId: null });
  const before = value.deck.length; value.claimCardReward(reward); value.claimCardReward(reward); render(); assert.equal(value.deck.length, before + 1);
});
test('Meta upgrades charge their real price, enforce funds and cap levels', () => {
  storage.set('voidcaster_meta_state_v1', JSON.stringify({ voidShards: 500, totalShardsEarned: 500, upgrades: {} }));
  mount(); assert.equal(value.buyMetaUpgrade('RESERVE_CELL'), true); render(); const first = 500 - value.metaState.voidShards;
  assert.equal(value.buyMetaUpgrade('RESERVE_CELL'), true); render(); const second = 500 - first - value.metaState.voidShards; assert.ok(first > 0 && second > first);
  assert.equal(value.buyMetaUpgrade('RESERVE_CELL'), false); assert.equal(value.buyMetaUpgrade('NOPE'), false); render(); assert.equal(value.metaState.upgrades.RESERVE_CELL, 2);
  storage.set('voidcaster_meta_state_v1', JSON.stringify({ voidShards: first - 1, totalShardsEarned: 0, upgrades: {} })); mount(); assert.equal(value.buyMetaUpgrade('RESERVE_CELL'), false);
});
test('Corrupt saves are reported and preserved for recovery', () => {
  storage.set('voidcaster_saved_run_v2', '{"version":2}'); mount(); assert.ok(value.saveWarning); assert.equal(storage.get('voidcaster_saved_run_v2'), '{"version":2}');
});
// ---- Prologue ----
// Enemy turns and the retry at the dock are timed; run them on demand.
const realTimeout = global.setTimeout; let timers = [];
const timed = run => { global.setTimeout = fn => { timers.push(fn); return timers.length; }; try { run(); } finally { global.setTimeout = realTimeout; timers = []; } };
const settle = () => { for (let i = 0; timers.length && i < 400; i++) { timers.shift()(); render(); } };
const playOut = () => { for (let i = 0; i < 120 && value.screen === 'COMBAT' && value.combatState.result === null; i++) {
  const engine = value.combatEngine, hand = value.combatState.hand;
  const card = hand.find(c => c.type === 'ATTACK' && engine.canPlayCard(c));
  if (card) value.playCard(card.id); else if (engine.canUseWeapon()) value.useWeapon(); else { value.endTurn(); settle(); }
  render(); } };
const enter = type => { value.selectNode(value.floorChoices.find(n => n.type === type && !n.isCompleted)); render(); };
/** Everything that decides how a run plays, without the ids that differ between two card objects. */
const runShape = s => JSON.stringify({ ...s, deck: s.deck.map(c => [c.baseId, c.level]), storyFlags: { ...s.storyFlags, dockVoice: undefined } });
const playDock = (classId, level, seed, answer) => {
  value.startRun(classId, level, seed, { prologue: true }); render();
  assert.equal(value.currentSectorId, 0); assert.ok(!value.deck.some(c => c.type === 'MALWARE'));
  enter('COMBAT'); playOut(); assert.equal(value.combatState.result, 'VICTORY'); assert.deepEqual(value.combatRewards, { credits: 0, xp: 0 });
  value.proceedAfterCombat(); render(); assert.equal(value.screen, 'REWARD'); assert.equal(value.cardRewardChoices.length, 3);
  value.claimCardReward(value.cardRewardChoices[0]); render(); assert.equal(value.currentFloor, 2);
  enter('REST'); assert.equal(value.upgradeCardInDeck(value.deck[0].id, true), true); render(); value.leaveRestOrShop(); render();
  value.advanceToNextFloor(); render(); assert.equal(value.currentFloor, 2, 'the airlock cannot be skipped');
  enter('COMBAT'); playOut(); value.proceedAfterCombat(); render(); assert.equal(value.currentFloor, 3); assert.equal(value.screen, 'SECTOR_MAP');
  mount().resumeSavedRun(); render(); assert.equal(value.currentSectorId, 0); assert.equal(value.currentFloor, 3);
  enter('EVENT'); value.resolveEventChoice(value.currentEvent.options[answer]); render(); value.closeEventModal(); render();
};
for (const [classId, level, seed] of [['CYBER_OPERATIVE', 0, 11], ['EXO_DREADNOUGHT', 3, 12], ['NANO_MANCER', 5, 13], ['VOID_STALKER', 1, 14]]) {
  test(`The dock leaves the run untouched (${classId}, level ${level})`, () => timed(() => {
    mount(); value.startRun(classId, level, seed); render(); const direct = runShape(save());
    playDock(classId, level, seed, seed % 2);
    assert.equal(value.currentSectorId, 1); assert.equal(value.currentFloor, 1); assert.equal(runShape(save()), direct);
    assert.equal(value.storyFlags.dockVoice, seed % 2 ? 'silent' : 'answered');
    const history = storage.get('voidcaster_history_v1'); assert.ok(!history || !JSON.parse(history).some(r => r.sector === 0));
  }));
}
test('Skipping the dock starts the same run with no trace of it', () => timed(() => {
  mount(); value.startRun('VOID_STALKER', 2, 77); render(); const direct = runShape(save());
  value.startRun('VOID_STALKER', 2, 77, { prologue: true }); render(); value.skipPrologue(); render();
  assert.equal(runShape(save()), direct); assert.equal(value.storyFlags.dockVoice, undefined);
  value.skipPrologue(); render(); assert.equal(runShape(save()), direct, 'it does nothing outside the dock');
}));
test('Losing at the dock starts the fight again with full HP and costs nothing', () => timed(() => {
  mount(); const shards = value.metaState.voidShards; value.startRun('CYBER_OPERATIVE', 0, 5, { prologue: true }); render(); enter('COMBAT');
  const first = value.combatEngine;
  for (let i = 0; i < 60 && value.combatEngine === first; i++) { value.endTurn(); settle(); render(); }
  assert.notEqual(value.combatEngine, first); assert.equal(value.screen, 'COMBAT'); assert.equal(value.dockRetries, 1);
  assert.equal(value.playerHp, value.playerMaxHp); assert.equal(value.combatState.turnNumber, 1); assert.equal(value.metaState.voidShards, shards);
  assert.equal(save().combatSnapshot.state.result, null);
  mount().resumeSavedRun(); render(); assert.equal(value.screen, 'COMBAT'); assert.equal(value.combatState.isCombatOver, false);
}));
// ---- Expansions and the laboratory ----
const META = 'voidcaster_meta_state_v1';
const withMeta = meta => { storage.delete('voidcaster_saved_run_v2'); storage.delete('voidcaster_history_v1'); storage.set(META, JSON.stringify({ voidShards: 0, totalShardsEarned: 0, upgrades: {}, completed: {}, ...meta })); mount(); };
const metaNow = () => JSON.parse(storage.get(META));
test('Expansions and specializations stay closed until a story is finished', () => {
  withMeta({}); value.startRun('CYBER_OPERATIVE', 0, 21, { story: 'FOSA', subclass: 'HARPOONER' }); render();
  assert.equal(value.currentSectorId, 1); assert.equal(value.selectedClass.subclass, undefined);
  for (const [story, first] of [['CORE', 1], ['FOSA', 11], ['BUCLE', 21]]) {
    withMeta({ completed: { CORE: 1 } }); value.startRun('CYBER_OPERATIVE', 0, 21, { story, subclass: 'HARPOONER' }); render();
    assert.equal(value.currentSectorId, first); assert.equal(value.selectedClass.subclass, 'HARPOONER');
  }
});
test('A victory recorded before 4.0 opens the expansions', () => {
  storage.delete(META); storage.set('voidcaster_history_v1', JSON.stringify([{ date: '2026-01-01', seed: 1, className: 'Cyber-Operativo', victory: true, sector: 3 }])); mount();
  value.startRun('NANO_MANCER', 0, 22, { story: 'BUCLE' }); render(); assert.equal(value.currentSectorId, 21);
});
test('An expansion fight resumes with its rules, hand and pending actions', () => {
  for (const story of ['FOSA', 'BUCLE']) {
    withMeta({ completed: { CORE: 1 } }); value.startRun('EXO_DREADNOUGHT', 0, 23, { story }); render(); enter('COMBAT');
    const before = value.combatEngine.getSnapshot(), seen = JSON.stringify(value.combatEngine.getIntentPreviews()), alarm = value.combatEngine.turnsToAlarm();
    mount().resumeSavedRun(); render(); assert.equal(value.screen, 'COMBAT');
    const after = value.combatEngine.getSnapshot(); assert.deepEqual(after.state.hand.map(c => c.id), before.state.hand.map(c => c.id)); assert.deepEqual(after.state.playerStatuses, before.state.playerStatuses);
    assert.equal(JSON.stringify(value.combatEngine.getIntentPreviews()), seen); assert.equal(value.combatEngine.turnsToAlarm(), alarm); assert.equal(alarm === null, story === 'FOSA');
  }
});
test('The laboratory decides how a run starts, and only from the next run on', () => {
  withMeta({}); value.startRun('CYBER_OPERATIVE', 0, 24); render(); const plain = { hp: value.playerMaxHp, credits: value.credits }; assert.equal(value.screen, 'SECTOR_MAP');
  withMeta({ voidShards: 5000, upgrades: { HULL_REINFORCEMENT: 5, STARTING_CREDITS: 3, IMPLANT_BAY: 2, LOCKER_CARD: 2, TRAINING: 1, REROLL: 2 } });
  value.startRun('CYBER_OPERATIVE', 0, 24); render(); assert.equal(value.playerMaxHp, plain.hp + 25); assert.equal(value.credits, plain.credits + 75);
  assert.equal(value.screen, 'REWARD'); assert.equal(value.implantRewardChoices.length, 3); assert.equal(value.cardRewardChoices.length, 3);
  value.claimImplantReward(value.implantRewardChoices[0].id); render(); assert.equal(value.implants.length, 1);
  const cards = value.cardRewardChoices.map(c => c.baseId).join(); value.rerollCardReward(); render(); assert.equal(value.rerollsLeft, 1); assert.notEqual(value.cardRewardChoices.map(c => c.baseId).join(), cards);
  const swapped = value.cardRewardChoices.map(c => c.baseId).join(); mount().resumeSavedRun(); render(); assert.equal(value.rerollsLeft, 1); assert.equal(value.cardRewardChoices.map(c => c.baseId).join(), swapped);
  value.buyMetaUpgrade('REROLL'); render(); assert.equal(value.rerollsLeft, 1, 'a purchase does not change the run in progress');
  const size = value.deck.length; value.claimCardReward(value.cardRewardChoices[0]); render(); assert.equal(value.deck.length, size + 1); assert.equal(value.screen, 'LEVEL_UP');
  value.chooseTalent(value.talentChoices[0].id); render(); assert.equal(value.screen, 'SECTOR_MAP'); assert.equal(value.currentFloor, 1); assert.ok(!value.floorChoices.some(n => n.isCompleted));
  withMeta({ upgrades: { TRAINING: 1 } }); value.startRun('CYBER_OPERATIVE', 0, 24); render(); assert.equal(value.screen, 'LEVEL_UP');
});
test('A resumed run quotes the passive as it works today', () => {
  withMeta({ completed: { CORE: 1 } }); value.startRun('NANO_MANCER', 0, 26, { subclass: 'CLOCKMAKER' }); render();
  const today = value.selectedClass.passiveDescription, deck = value.selectedClass.startingDeck;
  restoreFixture({ selectedClass: { ...save().selectedClass, passiveDescription: 'texto de otra versión' } });
  assert.equal(value.selectedClass.passiveDescription, today); assert.equal(value.selectedClass.subclass, 'CLOCKMAKER'); assert.deepEqual(value.selectedClass.startingDeck, deck);
});
test('A save from before 4.0 keeps playing without the laboratory', () => {
  withMeta({ upgrades: { HULL_REINFORCEMENT: 5, REROLL: 3 } }); value.startRun('VOID_STALKER', 0, 25); render(); const old = save(); delete old.lab; delete old.lastBreathUsed; delete old.rerollsUsed;
  storage.set('voidcaster_saved_run_v2', JSON.stringify(old)); mount().resumeSavedRun(); render(); assert.equal(value.screen, 'SECTOR_MAP'); assert.equal(value.rerollsLeft, 0); assert.equal(value.playerMaxHp, old.playerMaxHp);
});
test('Defeat pays shards once and leaves them in the purse', () => timed(() => {
  withMeta({ voidShards: 7 }); value.startRun('NANO_MANCER', 0, 26); render(); enter('COMBAT');
  for (let i = 0; i < 80 && value.screen === 'COMBAT' && value.combatState.result === null; i++) { value.endTurn(); settle(); render(); }
  settle(); render(); assert.equal(value.combatState?.result ?? 'DEFEAT', 'DEFEAT'); if (value.screen === 'COMBAT') { value.proceedAfterCombat(); settle(); render(); }
  assert.equal(value.screen, 'GAME_OVER'); assert.ok(value.lastShards.total >= 20); assert.equal(value.metaState.voidShards, 7 + value.lastShards.total);
  const paid = metaNow().voidShards; render(); mount(); assert.equal(value.metaState.voidShards, paid); assert.equal(storage.get('voidcaster_saved_run_v2') ?? null, null);
}));
test('Finishing an expansion is remembered and pays its victory', () => timed(() => {
  withMeta({ completed: { CORE: 1 } }); value.startRun('CYBER_OPERATIVE', 0, 27, { story: 'FOSA' }); render();
  restoreFixture({ sectorId: 12, floor: 6, floorChoices: value.floorChoices.map((n, i) => ({ ...n, floor: 6, isCompleted: i === 0 })), activeNodeId: null, screen: 'SECTOR_MAP' });
  value.advanceToNextFloor(); render(); assert.equal(value.screen, 'VICTORY'); assert.deepEqual(metaNow().completed, { CORE: 1, FOSA: 1 }); assert.ok(value.lastShards.victory > 0);
}));
console.log(`Controller regressions: ${pass} passed`);
