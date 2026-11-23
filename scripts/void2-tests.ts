import assert from 'node:assert/strict';
import { CombatEngine, CombatSnapshot } from '../src/engine/CombatEngine';
import { createRng } from '../src/engine/rng';
import { CHARACTER_CLASSES } from '../src/data/classes';
import { createCardInstance, reserveCardInstanceIds } from '../src/data/cards';
import { createEnemyInstance } from '../src/data/enemies';
import { RESONANCES, cardTags, pactOffers, resonanceReadiness, analyzeResonance } from '../src/data/resonances';
import { WEAPONS } from '../src/data/weapons';
import { pickChainEventId, getPactChronicle, PACT_STORY_FLAG_FOR_DEVICE } from '../src/data/story';
import { STORY_EVENTS } from '../src/data/events';
import { signalArt } from '../src/art/signalArt';
import { buildCardBonus, buildWeaponBonus, buildAction } from './build-policy';
import { parseRunSave } from '../src/engine/saveValidation';
import { ParticleFX } from '../src/fx/ParticleSystem';
import type { Card, Enemy, CyberwareImplant } from '../src/types/game';

let passed = 0, failed = 0;
function test(name: string, work: () => void) { try { work(); passed++; console.log(`PASS ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}`, e); } }
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const cls = { ...clone(CHARACTER_CLASSES[0]), id: 'TEST', startingShield: 0 };
function enemy(id = 'SECURITY_DRONE'): Enemy {
  const e = createEnemyInstance(id, 0); e.hp = e.maxHp = 1000; e.shield = 0; e.statuses = {};
  e.intentSequence = [{ type: 'ATTACK', value: 3, description: 'Tiro de prueba', icon: 'Crosshair', color: '#ffffff' }];
  e.currentIntent = e.intentSequence[0]; return e;
}
function engine(implants: CyberwareImplant[] = [], exposure = 0, enemies = [enemy()], snapshot?: CombatSnapshot, onStateChange = () => undefined) {
  return new CombatEngine({ characterClass: cls, deck: Array.from({ length: 10 }, () => createCardInstance('KINETIC_STRIKE')),
    enemies, implants, talents: [], currentHp: 70, maxHp: 100, rng: createRng(4242), snapshot, voidExposure: exposure, silent: true, onStateChange });
}
function card(e: CombatEngine, fields: Partial<Card> = {}): Card {
  const c = { ...createCardInstance('KINETIC_STRIKE'), energyCost: 0, damage: 1, ...fields };
  e.getState().hand.push(c); e.getState().energy = 20; return c;
}
function play(e: CombatEngine, fields: Partial<Card> = {}) { const c = card(e, fields); e.playCard(c.id); return c; }
function resonance(id: string) { return [RESONANCES.find(r => r.id === id)!]; }

test('RNG resumes its cursor, not only its seed', () => { const a = createRng(87); a.next(); a.shuffle([1, 2, 3]); const b = createRng(87, a.getState()); for (let i = 0; i < 50; i++) assert.equal(a.next(), b.next()); });
test('Restored card IDs cannot collide with newly acquired cards', () => { reserveCardInstanceIds([{ id: 'KINETIC_STRIKE#99999' } as Card]); assert.equal(createCardInstance('KINETIC_STRIKE').id, 'KINETIC_STRIKE#100000'); });
test('Card preview is pure and equals actual execution including lethal heal', () => {
  const e = engine(); const c = card(e, { damage: 2000, keywords: ['SIPHON'], healOnKill: 3 });
  const before = JSON.stringify(e.getSnapshot()); const preview = e.previewCard(c.id);
  assert.equal(JSON.stringify(e.getSnapshot()), before); e.playCard(c.id);
  assert.equal(preview.hpDelta, e.getState().playerHp - 70); assert.equal(preview.result, 'VICTORY'); assert.equal(e.getState().playerHp, 100);
});
test('A lethal sacrifice cannot be waived by killing the last enemy', () => { const e = engine(); e.getState().playerHp = 2; play(e, { damage: 2000, heal: -3 }); assert.equal(e.getState().result, 'DEFEAT'); });
test('Mid-player-turn snapshot continues identically through a shuffle', () => {
  const e = engine(); play(e, { shield: 4 }); const restored = engine([], 0, [], e.getSnapshot());
  for (let i = 0; i < 5; i++) { e.endTurn(true); restored.endTurn(true); }
  assert.deepEqual(e.getSnapshot(), restored.getSnapshot());
});

const nativeSet = globalThis.setTimeout, nativeClear = globalThis.clearTimeout;
function withTimers(work: (tick: () => void) => void) {
  const queue = new Map<number, () => void>(); let next = 0;
  globalThis.setTimeout = ((fn: () => void) => { queue.set(++next, fn); return next; }) as any;
  globalThis.clearTimeout = ((id: number) => { queue.delete(id); }) as any;
  const tick = () => { const row = queue.entries().next().value; if (row) { queue.delete(row[0]); row[1](); } };
  try { work(tick); } finally { globalThis.setTimeout = nativeSet; globalThis.clearTimeout = nativeClear; }
}
test('Resume between enemy actions never repeats an attacker', () => withTimers(tick => {
  const enemies = [enemy(), { ...enemy(), instanceId: 'SECOND#1' }];
  const e = engine([], 0, enemies); const reference = engine([], 0, [], e.getSnapshot()); reference.endTurn(true);
  e.endTurn(); tick(); assert.equal(e.getSnapshot().pendingPhase?.index, 1);
  const resumed = engine([], 0, [], e.getSnapshot()); e.dispose(); resumed.resumePendingPhase(true);
  assert.deepEqual(resumed.getSnapshot(), reference.getSnapshot());
}));
test('Resume after enemy DoTs never applies a second tick', () => withTimers(tick => {
  const e = engine(); e.getState().enemies[0].statuses.BURN = 9;
  const reference = engine([], 0, [], e.getSnapshot()); reference.endTurn(true);
  e.endTurn(); tick(); tick(); assert.equal(e.getSnapshot().pendingPhase?.stage, 'NEXT_TURN');
  const resumed = engine([], 0, [], e.getSnapshot()); e.dispose(); resumed.resumePendingPhase(true);
  assert.deepEqual(resumed.getSnapshot(), reference.getSnapshot());
}));
test('Disposed engines never complete stale enemy timers', () => withTimers(tick => { const e = engine(); e.endTurn(); const hp = e.getState().playerHp; e.dispose(); tick(); assert.equal(e.getState().playerHp, hp); }));
test('A boss phase crossed by DoT preserves the new phase opening intent', () => {
  const boss = enemy(); boss.isBoss = true; boss.phases = [
    { name: 'A', hpThreshold: 1, intentSequence: boss.intentSequence },
    { name: 'B', hpThreshold: .5, intentSequence: [{ ...boss.currentIntent, type: 'DEFEND', value: 20 }, boss.currentIntent] }
  ]; const e = engine([], 0, [boss]); e.getState().enemies[0].hp = 505; e.getState().enemies[0].statuses.BURN = 10;
  e.endTurn(true); assert.equal(e.getState().enemies[0].currentPhase, 1); assert.equal(e.getState().enemies[0].currentIntent.type, 'DEFEND');
});
test('Pacts are seeded, exclusive and never repeat an owned device', () => { const a = pactOffers(21, 2, []); assert.equal(a.length, 2); assert.deepEqual(a, pactOffers(21, 2, [])); assert.ok(!pactOffers(21, 2, [a[0].id]).some(r => r.id === a[0].id)); });
test('Malware has no build tags and cannot feed purge engines', () => { assert.deepEqual(cardTags(createCardInstance('MALWARE_OVERHEAT')), []); const e = engine(resonance('NULL_ARCHIVE')); const c = createCardInstance('MALWARE_OVERHEAT'); e.getState().hand = [c]; e.playCard(c.id); assert.equal(e.getState().playerStatuses.OVERCLOCK ?? 0, 0); });
test('Echo triggers on attack 2, once, and survives reload without resetting its budget', () => {
  const e = engine(resonance('ECHO_LENS')); play(e); play(e); assert.equal(e.getState().enemies[0].hp, 993);
  const resumed = engine([], 0, [], e.getSnapshot()); play(resumed); assert.equal(resumed.getState().enemies[0].hp, 992);
  resumed.endTurn(true); play(resumed); play(resumed); assert.equal(resumed.getState().enemies[0].hp, 985);
});
test('Ash converter requires burning target, triggers once and spreads across the roster', () => {
  const e = engine(resonance('ASH_CONVERTER'), 0, [enemy(), { ...enemy(), instanceId: 'SECOND#1' }]);
  play(e, { damage: 0, shield: 3 }); assert.equal(e.getState().enemies[0].statuses.BURN ?? 0, 0);
  e.getState().enemies[0].statuses.BURN = 1; play(e, { damage: 0, shield: 3 }); play(e, { damage: 0, shield: 3 });
  assert.equal(e.getState().enemies[0].statuses.BURN, 4); assert.equal(e.getState().enemies[1].statuses.BURN, 3);
});
test('Choir extends existing and new drones and grants next-turn focus', () => {
  const e = engine(resonance('CHOIR_BUS')); play(e, { damage: 0, type: 'DEPLOYABLE', deployable: { name: 'Test drone', icon: 'Bot', turns: 2, damagePerTurn: 1 } });
  assert.equal(e.getState().deployables[0].turnsLeft, 3); assert.equal(e.getState().playerStatuses.FOCUS, 1);
  e.endTurn(true); assert.equal(e.getState().energy, 4);
});
test('Red capacitor pays HP and grants resources once, no lethal rescue', () => {
  const e = engine(resonance('RED_CAPACITOR')); play(e, { damage: 0, heal: -4 }); assert.equal(e.getState().playerHp, 66); assert.equal(e.getState().energy, 21);
  play(e, { damage: 0, heal: -4 }); assert.equal(e.getState().energy, 20);
  e.getState().playerHp = 1; e.endTurn(true); assert.equal(e.getState().result, 'DEFEAT');
  const dying = engine(resonance('RED_CAPACITOR')); dying.getState().playerHp = 1; play(dying, { damage: 0, heal: -4 }); assert.equal(dying.getState().result, 'DEFEAT'); assert.equal(dying.getState().energy, 20);
});
test('Rot relay spreads capped corrosion to every survivor', () => { const e = engine(resonance('ROT_RELAY'), 0, [enemy(), { ...enemy(), instanceId: 'B#1' }, { ...enemy(), instanceId: 'C#2' }]); e.getState().enemies[0].statuses.CORROSION = 30; play(e, { damage: 2000 }); assert.deepEqual(e.getState().enemies.map(n => n.statuses.CORROSION), [8, 8]); });
test('Prism requires EMP and its area burst bypasses shield', () => { const e = engine(resonance('PRISM_ARRAY')); e.getState().enemies[0].shield = 30; e.getState().enemies[0].statuses.SHOCK = 1; play(e, { type: 'PROTOCOL', damage: 0 }); assert.equal(e.getState().enemies[0].hp, 996); assert.equal(e.getState().enemies[0].shield, 30); });
test('Null archive supports playable purge cards', () => { const e = engine(resonance('NULL_ARCHIVE')); play(e, { damage: 0, keywords: ['PURGE'] }); assert.equal(e.getState().playerStatuses.OVERCLOCK, 5); assert.equal(e.getState().playerShield, 3); });
test('Exposure I grants exactly one extra enemy cloak', () => { const e = engine([], 1); play(e); assert.equal(e.getState().enemies[0].hp, 1000); play(e); assert.equal(e.getState().enemies[0].hp, 999); });
test('Exposure II inserts purgeable malware only at turn 3', () => { const e = engine([], 2); e.endTurn(true); assert.ok(!e.getState().discardPile.some(c => c.type === 'MALWARE')); e.endTurn(true); assert.equal(e.getState().discardPile.filter(c => c.baseId === 'MALWARE_OVERHEAT').length, 1); });
test('Exposure III renews boss cloak at a phase transition', () => { const b = enemy(); b.isBoss = true; b.phases = [{ name: 'A', hpThreshold: 1, intentSequence: b.intentSequence }, { name: 'B', hpThreshold: .5, intentSequence: b.intentSequence }]; const e = engine([], 3, [b]); play(e); play(e, { damage: 510 }); assert.equal(e.getState().enemies[0].statuses.CLOAK, 1); });
test('Extreme stacked rules remain bounded over 250 turns', () => {
  const e = engine(RESONANCES); e.getState().playerHp = e.getState().playerMaxHp = 100000;
  for (let i = 0; i < 250; i++) { for (let j = 0; j < 7; j++) play(e, { damage: 0, type: 'PROTOCOL', shield: 1, heal: -1, keywords: ['PURGE'] }); e.endTurn(true); }
  assert.ok(e.getState().combatLog.length <= 60); assert.ok(e.getState().hand.length <= 7); assert.ok(Number.isFinite(e.getState().playerHp));
});
test('Save validation accepts legacy v2 and exact combat snapshots', () => {
  const saved = { version: 2, selectedClass: cls, classId: cls.id, screen: 'COMBAT', seed: 1, playerHp: 70, playerMaxHp: 100,
    credits: 45, sectorId: 1, floor: 3, deck: [createCardInstance('KINETIC_STRIKE')], implants: [], talents: [], floorChoices: [], stats: {}, restActionTaken: true };
  assert.equal(parseRunSave(JSON.stringify(saved)).restActionTaken, true);
  assert.ok(parseRunSave(JSON.stringify({ ...saved, combatSnapshot: engine().getSnapshot() })).combatSnapshot);
});
test('Truncated saves and duplicate pile IDs are rejected', () => {
  assert.throws(() => parseRunSave('{')); assert.throws(() => parseRunSave('{"version":2}'));
  const snapshot = engine().getSnapshot(); snapshot.state.discardPile.push(snapshot.state.hand[0]);
  const saved = { version: 2, selectedClass: cls, classId: cls.id, screen: 'COMBAT', seed: 1, playerHp: 70, playerMaxHp: 100,
    credits: 45, sectorId: 1, floor: 3, deck: [], implants: [], talents: [], floorChoices: [], stats: {}, combatSnapshot: snapshot };
  assert.throws(() => parseRunSave(JSON.stringify(saved)), /duplicadas/);
});
test('Reserve Cell level 2 really grants two energy, legacy level 1 remains compatible', () => {
  const cell: CyberwareImplant = { id: 'R', name: 'R', description: '', icon: 'Zap', rarity: 'RARE', trigger: 'TURN_START', effectId: 'STARTING_ENERGY', value: 2 };
  assert.equal(engine([cell]).getState().energy, 5); assert.equal(engine([{ ...cell, value: undefined }]).getState().energy, 4);
});
test('FX stay bounded and clear completely on unmount', () => {
  ParticleFX.setCanvas({ width: 500, height: 500, getContext: () => ({}) } as any);
  for (let i = 0; i < 300; i++) { ParticleFX.spawnImpactSparks(50, 50, '#fff', 5000); ParticleFX.addDamageText(50, 50, 1, 'NORMAL'); ParticleFX.spawnLaserBeam(0, 0, 10, 10); }
  const d = ParticleFX.getDiagnostics(); assert.ok(d.particles <= 512); assert.ok(d.texts <= 40); assert.ok(d.beams <= 24);
  ParticleFX.setCanvas(null); assert.deepEqual(ParticleFX.getDiagnostics(), { particles: 0, texts: 0, beams: 0, running: false });
});
test('Forecast resolves allied buffs before the next enemy attacks, without mutating live state', () => {
  const support = enemy(); support.currentIntent = support.intentSequence[0] = { type: 'BUFF', statusType: 'OVERCLOCK', statusValue: 5, buffAllies: true, description: 'Coordinación', icon: 'Cpu', color: '#fff' };
  const attacker = { ...enemy(), instanceId: 'B#1' }; const e = engine([], 0, [support, attacker]);
  const before = JSON.stringify(e.getSnapshot()); const preview = e.getIntentPreviews();
  assert.equal(preview[1].hpLoss, 8); assert.equal(JSON.stringify(e.getSnapshot()), before); e.endTurn(true); assert.equal(e.getState().playerHp, 62);
});
test('Forecast includes reactive shields gained between hits', () => {
  const armor: CyberwareImplant = { id: 'ARMOR', name: 'Reactive', description: '', rarity: 'RARE', icon: 'Shield', trigger: 'ON_TAKE_DAMAGE', effectId: 'DAMAGE_TO_SHIELD', value: 5 };
  const attacker = enemy(); attacker.currentIntent = attacker.intentSequence[0] = { ...attacker.currentIntent, hits: 3 };
  const e = engine([armor], 0, [attacker]); const preview = e.getIntentPreviews()[0]; e.endTurn(true);
  assert.equal(preview.hpLoss, 70 - e.getState().playerHp);
  assert.equal(preview.hpLoss, 4); assert.equal(preview.blocked, 5);
});
test('Build advice distinguishes trigger requirements from cards that only benefit', () => {
  const attack = createCardInstance('KINETIC_STRIKE');
  const archive = RESONANCES.find(r => r.id === 'NULL_ARCHIVE')!;
  assert.match(resonanceReadiness(archive, [attack]), /Activadores: Purga 0/);
  assert.match(resonanceReadiness(archive, [{ ...attack, keywords: ['PURGE'] }]), /Activadores: Purga 1/);
  assert.match(resonanceReadiness(archive, [{ ...attack, type: 'MALWARE', keywords: ['PURGE'] }]), /Activadores: Purga 0/);
  const prism = RESONANCES.find(r => r.id === 'PRISM_ARRAY')!;
  const advice = resonanceReadiness(prism, [{ ...attack, type: 'PROTOCOL' }]);
  assert.match(advice, /Protocolo 1/); assert.match(advice, /EMP: 0/);
});
test('Adaptive offers fix seed 4242 across 10000 seeded class cases', () => {
  for (const cls of CHARACTER_CLASSES) {
    const loadout = { deck: cls.startingDeck.map(id => createCardInstance(id)), weapon: cls.weapon };
    for (let seed = 0; seed < 2500; seed++) {
      const offers = pactOffers(seed, 1, [], loadout);
      assert.equal(new Set(offers.map(r => r.id)).size, 2);
      assert.equal(analyzeResonance(offers[0], loadout).ready, true);
    }
  }
  const loadout = { deck: CHARACTER_CLASSES[0].startingDeck.map(id => createCardInstance(id)), weapon: WEAPONS.GAUSS_SIDEARM };
  assert.equal(pactOffers(4242, 1, [], loadout)[0].id, 'ECHO_LENS');
  const ids = pactOffers(4242, 1, [], loadout).map(r => r.id);
  assert.deepEqual(pactOffers(4242, 1, [], { deck: [] }, ids).map(r => r.id), ids);
  assert.ok(!pactOffers(1, 2, ['ECHO_LENS'], loadout).some(r => r.id === 'ECHO_LENS'));
});
test('Weapons and drones supply statuses; amplifiers never masquerade as sources', () => {
  const ash = RESONANCES.find(r => r.id === 'ASH_CONVERTER')!;
  const shield = { ...createCardInstance('KINETIC_STRIKE'), shield: 5 };
  assert.equal(analyzeResonance(ash, { deck: [shield], weapon: WEAPONS.PLASMA_CLAYMORE }).ready, true);
  assert.equal(analyzeResonance(ash, { deck: [shield], talents: [{ id: 'AMP', name: 'Amp', description: '', icon: 'Flame', tier: 1, effectId: 'BURN_AMPLIFY', value: 1 }] }).ready, false);
  const drone = { ...shield, type: 'DEPLOYABLE' as const, shield: 0, deployable: { name: 'Heat drone', icon: 'Bot', turns: 2, targetStatusPerTurn: { type: 'BURN' as const, value: 2 } } };
  assert.equal(analyzeResonance(ash, { deck: [shield, drone] }).ready, true);
  const echo = RESONANCES[0];
  assert.equal(analyzeResonance(echo, { deck: [shield], weapon: WEAPONS.GAUSS_SIDEARM }).ready, false);
});
test('Resonance telemetry survives resume and previews leave its totals untouched', () => {
  const e = engine(resonance('ECHO_LENS')); play(e); play(e);
  assert.equal(e.getState().resonanceStats?.ECHO_LENS.activations, 1);
  assert.equal(e.getState().resonanceStats?.ECHO_LENS.damage, 5);
  const restored = engine([], 0, [], e.getSnapshot());
  const c = card(restored); const before = JSON.stringify(restored.getState().resonanceStats);
  restored.previewCard(c.id); assert.equal(JSON.stringify(restored.getState().resonanceStats), before);
  restored.endTurn(true); play(restored); play(restored);
  assert.equal(restored.getState().resonanceStats?.ECHO_LENS.activations, 2);
});
test('Build policy values missing sources and executes an available resonance', () => {
  const loadout = { deck: [createCardInstance('KINETIC_STRIKE')], implants: resonance('PRISM_ARRAY'), weapon: WEAPONS.GAUSS_SIDEARM };
  const source = { ...createCardInstance('KINETIC_STRIKE'), statusesApplied: [{ type: 'SHOCK' as const, value: 1 }] };
  assert.ok(buildCardBonus(source, loadout) > buildCardBonus(createCardInstance('KINETIC_STRIKE'), loadout));
  assert.ok(buildWeaponBonus(WEAPONS.TESLA_DISRUPTOR, loadout) > buildWeaponBonus(WEAPONS.GAUSS_SIDEARM, loadout));
  const e = engine(resonance('PRISM_ARRAY')); e.getState().enemies[0].statuses.SHOCK = 1;
  card(e, { type: 'PROTOCOL', shield: 4 }); // Its damage consumes the last EMP before the resonance.
  assert.equal(buildAction(e), null);
  const trigger = card(e, { type: 'PROTOCOL', damage: 0, shield: 4 }); const action = buildAction(e); assert.ok(action);
  assert.equal(action.cardId, trigger.id);
  e.playCard(action.cardId, action.targetId); assert.equal(e.getState().resonanceStats?.PRISM_ARRAY.activations, 1);
});
test('Reactive pact chains trigger once, yield to Echo-4, and record epilogue notes', () => {
  assert.equal(PACT_STORY_FLAG_FOR_DEVICE.RED_CAPACITOR, 'pactRedCapacitor');
  assert.equal(PACT_STORY_FLAG_FOR_DEVICE.CHOIR_BUS, 'pactChoirBus');
  assert.equal(PACT_STORY_FLAG_FOR_DEVICE.NULL_ARCHIVE, 'pactNullArchive');
  assert.equal(pickChainEventId(1, { pactRedCapacitor: true }), 'PACT_HEARTBEAT');
  assert.equal(pickChainEventId(2, { pactChoirBus: true }), 'PACT_CHOIR');
  assert.equal(pickChainEventId(3, { pactNullArchive: true }), 'PACT_ARCHIVE');
  // Echo-4 retains priority in sector 2 when both flags are present
  assert.equal(pickChainEventId(2, { echo: 'hosted', pactRedCapacitor: true }), 'ECHO_SIGNAL');
  assert.equal(pickChainEventId(2, { echo: 'hosted', echoSignalSeen: true, pactRedCapacitor: true }), 'PACT_HEARTBEAT');
  // Seen flags prevent repeating the same reactive chain
  assert.equal(pickChainEventId(2, { pactRedCapacitor: true, pactHeartbeatSeen: true }), null);
  assert.equal(pickChainEventId(2, { pactChoirBus: true, pactChoirSeen: true }), null);
  assert.equal(pickChainEventId(3, { pactNullArchive: true, pactArchiveSeen: true }), null);
  // Every reactive event has visible choices and epilogue notes reflect permanent outcomes
  for (const id of ['PACT_HEARTBEAT', 'PACT_CHOIR', 'PACT_ARCHIVE']) {
    assert.ok(STORY_EVENTS[id] && STORY_EVENTS[id].options.length >= 3);
  }
  assert.equal(getPactChronicle({}).length, 0);
  assert.equal(getPactChronicle({ capacitorCalibrated: true, choirHarmonized: true, archiveRewritten: true }).length, 3);
});
test('Vector art engine yields distinct illustrations across operators, bosses, and card archetypes', () => {
  const classSvgs = new Set(CHARACTER_CLASSES.map(c => signalArt('classes', c.avatarImage)));
  assert.equal(classSvgs.size, CHARACTER_CLASSES.length);
  const bossSvgs = new Set(['overseer_nexus', 'warlord_malakor', 'singularity_core'].map(id => signalArt('enemies', id)));
  assert.equal(bossSvgs.size, 3);
  const cardSvgs = new Set(['BREACHING_ROUND', 'SHRAPNEL_BURST', 'STIM_INJECTION', 'SCRAP_SHIELD', 'TACTICAL_ROLL', 'DEFENSE_DRONE', 'MALWARE_GLITCH'].map(id => signalArt('cards', id)));
  assert.equal(cardSvgs.size, 7);
});
console.log(`Voidcaster 2.0: ${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
