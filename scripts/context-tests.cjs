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
  mount(); assert.equal(value.buyMetaUpgrade('RESERVE_CELL', 0), true); assert.equal(value.buyMetaUpgrade('RESERVE_CELL', 0), true);
  assert.equal(value.buyMetaUpgrade('RESERVE_CELL', 0), false); render(); assert.equal(value.metaState.voidShards, 362); assert.equal(value.metaState.upgrades.RESERVE_CELL, 2);
});
test('Corrupt saves are reported and preserved for recovery', () => {
  storage.set('voidcaster_saved_run_v2', '{"version":2}'); mount(); assert.ok(value.saveWarning); assert.equal(storage.get('voidcaster_saved_run_v2'), '{"version":2}');
});
console.log(`Controller regressions: ${pass} passed`);
