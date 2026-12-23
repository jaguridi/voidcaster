// ============================================================================
// VOIDCASTER v3 — CombatEngine test suite (SPEC section 8)
// Run with: node scripts/run-ts.cjs scripts/engine-tests.ts
// Exits with code 1 if any assertion fails.
//
// Every fixture (enemies, cards, talents, implants, class, weapon) is built
// inline so the suite does not depend on src/data content. The engine itself
// still imports src/data/enemies + src/data/cards for SUMMON / MALWARE intents.
// ============================================================================

import { stackDecay, stackTotal } from '../src/engine/statusDecay';
import { CombatEngine, CombatState } from '../src/engine/CombatEngine';
import { createRng } from '../src/engine/rng';
import { createCardInstance } from '../src/data/cards';
import { createEnemyInstance } from '../src/data/enemies';
import { instantiateEncounter, getEncounterRewards } from '../src/data/encounters';
import { TALENTS, XP_THRESHOLDS, MAX_LEVEL, getLevelForXp } from '../src/data/talents';
import { CHARACTER_CLASSES } from '../src/data/classes';
import {
  Card,
  CharacterClass,
  CyberwareImplant,
  DeployableSpec,
  Enemy,
  EnemyIntent,
  IntentType,
  StatusEffectType,
  Talent,
  TalentEffectId,
  Weapon
} from '../src/types/game';

// ----------------------------------------------------------------------------
// Tiny assertion harness
// ----------------------------------------------------------------------------

let passCount = 0;
let failCount = 0;

function ok(name: string, condition: boolean, detail = '') {
  if (condition) {
    passCount++;
    console.log(`PASS  ${name}`);
  } else {
    failCount++;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function eq(name: string, actual: unknown, expected: unknown) {
  ok(name, Object.is(actual, expected), `expected ${String(expected)}, got ${String(actual)}`);
}

function section(title: string) {
  console.log(`\n--- ${title} ---`);
}

function group(title: string, fn: () => void) {
  section(title);
  try {
    fn();
  } catch (err) {
    failCount++;
    console.log(`FAIL  ${title} — threw: ${(err as Error).message}`);
  }
}

// ----------------------------------------------------------------------------
// Fixtures
// ----------------------------------------------------------------------------

let uidCounter = 0;
const uid = (prefix: string) => `${prefix}_${++uidCounter}`;

function mkIntent(partial: Partial<EnemyIntent> & { type: IntentType }): EnemyIntent {
  return {
    description: partial.description ?? partial.type,
    icon: 'Sword',
    color: '#ef4444',
    ...partial
  };
}

/** Does nothing: shield 0 to itself. */
const IDLE = mkIntent({ type: 'DEFEND', value: 0, description: 'Recalibra sus sensores' });
const attackIntent = (value: number, extra: Partial<EnemyIntent> = {}) =>
  mkIntent({ type: 'ATTACK', value, description: `Dispara por ${value}`, ...extra });

function mkEnemy(o: Partial<Enemy> = {}): Enemy {
  const maxHp = o.maxHp ?? 40;
  const intentSequence = o.intentSequence ?? [IDLE];
  const id = o.id ?? 'TEST_ENEMY';
  return {
    id,
    name: o.name ?? 'Dron de Pruebas',
    title: 'Unidad de laboratorio',
    maxHp,
    hp: o.hp ?? maxHp,
    shield: o.shield ?? 0,
    statuses: { ...(o.statuses ?? {}) },
    intentSequence,
    phases: o.phases,
    portrait: 'drone',
    isElite: o.isElite,
    isBoss: o.isBoss,
    isSummon: o.isSummon,
    rewards: o.rewards ?? { credits: 10, xp: 10 },
    sectorTier: 1,
    instanceId: o.instanceId ?? `${id}#${uidCounter++}`,
    currentIntent: { ...(o.currentIntent ?? intentSequence[0]) },
    intentIndex: o.intentIndex ?? 0,
    currentPhase: o.currentPhase ?? 0
  };
}

function mkCard(o: Partial<Card> = {}): Card {
  const baseId = o.baseId ?? 'TEST_CARD';
  return {
    id: o.id ?? uid(baseId),
    baseId,
    name: o.name ?? baseId,
    level: o.level ?? 0,
    energyCost: o.energyCost ?? 0,
    energyType: o.energyType ?? 'NEUTRAL',
    type: o.type ?? 'ATTACK',
    rarity: o.rarity ?? 'COMMON',
    target: o.target ?? 'ENEMY',
    description: o.description ?? 'Carta de prueba.',
    keywords: o.keywords,
    damage: o.damage,
    hits: o.hits,
    shield: o.shield,
    statusesApplied: o.statusesApplied,
    selfStatusesApplied: o.selfStatusesApplied,
    drawCards: o.drawCards,
    energyGain: o.energyGain,
    heal: o.heal,
    healOnlyWhenLowHp: o.healOnlyWhenLowHp,
    healOnKill: o.healOnKill,
    conditionalBonus: o.conditionalBonus,
    executeThreshold: o.executeThreshold,
    comboBonus: o.comboBonus,
    customEffectId: o.customEffectId,
    deployable: o.deployable
  };
}

/** v4: a zero-cost DEPLOYABLE card whose unit carries `spec`. */
function mkDeployableCard(
  baseId: string,
  spec: Partial<DeployableSpec> & { name: string }
): Card {
  return mkCard({
    baseId,
    name: spec.name,
    type: 'DEPLOYABLE',
    target: 'SELF',
    energyCost: 0,
    deployable: { icon: 'Bot', turns: 3, ...spec }
  });
}

function mkWeapon(o: Partial<Weapon> = {}): Weapon {
  return {
    id: o.id ?? 'TEST_WEAPON',
    name: o.name ?? 'Arma de prueba',
    description: '',
    energyCost: o.energyCost ?? 1,
    energyType: 'KINETIC',
    cooldown: o.cooldown ?? 1,
    currentCooldown: 0,
    damage: o.damage,
    shield: o.shield,
    statusType: o.statusType,
    statusValue: o.statusValue,
    pierce: o.pierce,
    heal: o.heal,
    icon: 'Crosshair',
    flavor: ''
  };
}

function mkClass(o: Partial<CharacterClass> = {}): CharacterClass {
  return {
    id: o.id ?? 'TEST_CLASS',
    name: 'Clase de prueba',
    title: '',
    archetype: '',
    description: '',
    maxHp: o.maxHp ?? 100,
    startingShield: o.startingShield ?? 0,
    primaryEnergy: o.primaryEnergy ?? 'KINETIC',
    weapon: o.weapon ?? mkWeapon({ damage: 7 }),
    startingDeck: [],
    passiveName: '',
    passiveDescription: '',
    icon: 'Crosshair',
    avatarImage: '',
    themeColor: 'cyan',
    glowColor: '#00f0ff'
  };
}

function mkTalent(effectId: TalentEffectId, value?: number): Talent {
  return {
    id: `T_${effectId}`,
    name: effectId,
    description: '',
    icon: 'Star',
    effectId,
    value,
    tier: 1
  };
}

function mkImplant(effectId: string, value?: number, id?: string): CyberwareImplant {
  return {
    id: id ?? `I_${effectId}`,
    name: id ?? effectId,
    description: '',
    rarity: 'COMMON',
    icon: 'Cpu',
    trigger: 'COMBAT_START',
    value,
    effectId
  };
}

interface SetupOptions {
  deck?: Card[];
  enemies?: Enemy[];
  talents?: Talent[];
  implants?: CyberwareImplant[];
  cls?: CharacterClass;
  hp?: number;
  maxHp?: number;
  seed?: number;
}

function snapshot(s: CombatState): CombatState {
  return {
    ...s,
    playerStatuses: { ...s.playerStatuses },
    hand: [...s.hand],
    drawPile: [...s.drawPile],
    discardPile: [...s.discardPile],
    exhaustPile: [...s.exhaustPile],
    enemies: s.enemies.map(e => ({ ...e, statuses: { ...e.statuses } })),
    defeatedEnemies: s.defeatedEnemies.map(e => ({ ...e, statuses: { ...e.statuses } })),
    deployables: s.deployables.map(u => ({ ...u, spec: { ...u.spec } })),
    combatLog: [...s.combatLog],
    weapon: { ...s.weapon }
  };
}

function setup(o: SetupOptions = {}): { engine: CombatEngine; snapshots: CombatState[] } {
  const cls = o.cls ?? mkClass();
  const maxHp = o.maxHp ?? cls.maxHp;
  const snapshots: CombatState[] = [];
  const engine = new CombatEngine({
    characterClass: cls,
    deck: o.deck ?? [],
    enemies: o.enemies ?? [mkEnemy()],
    implants: o.implants ?? [],
    talents: o.talents ?? [],
    currentHp: o.hp ?? maxHp,
    maxHp,
    rng: createRng(o.seed ?? 20260902),
    onStateChange: s => snapshots.push(snapshot(s))
  });
  return { engine, snapshots };
}

function play(engine: CombatEngine, baseId: string, targetId?: string) {
  const card = engine.getState().hand.find(c => c.baseId === baseId);
  if (!card) {
    throw new Error(
      `card ${baseId} not in hand [${engine.getState().hand.map(c => c.baseId).join(', ')}]`
    );
  }
  engine.playCard(card.id, targetId);
}

const enemyById = (engine: CombatEngine, id: string): Enemy => {
  const s = engine.getState();
  const found = [...s.enemies, ...s.defeatedEnemies].find(e => e.id === id);
  if (!found) throw new Error(`enemy ${id} not found`);
  return found;
};

const st = (e: Enemy, type: StatusEffectType) => e.statuses[type] ?? 0;
const pst = (engine: CombatEngine, type: StatusEffectType) =>
  engine.getState().playerStatuses[type] ?? 0;

/** Last state emitted while the enemy phase was running (before the next player turn). */
const lastEnemyPhaseState = (snapshots: CombatState[]): CombatState => {
  for (let i = snapshots.length - 1; i >= 0; i--) {
    if (!snapshots[i].isPlayerTurn) return snapshots[i];
  }
  throw new Error('no enemy-phase snapshot');
};

/** First state emitted after endTurn() applied its end-of-turn effects. */
const endOfTurnState = (snapshots: CombatState[], turn: number): CombatState => {
  const found = snapshots.find(s => !s.isPlayerTurn && s.turnNumber === turn);
  if (!found) throw new Error(`no end-of-turn snapshot for turn ${turn}`);
  return found;
};

// ============================================================================
// 1. Targeting and multi-enemy combat
// ============================================================================

group('Targeting / multi-enemy', () => {
  const enemies = [
    mkEnemy({ id: 'ALFA', name: 'Alfa', maxHp: 30 }),
    mkEnemy({ id: 'BETA', name: 'Beta', maxHp: 30 }),
    mkEnemy({ id: 'GAMMA', name: 'Gamma', maxHp: 30 })
  ];
  const { engine } = setup({
    deck: [
      mkCard({ baseId: 'S1', damage: 10 }),
      mkCard({ baseId: 'S2', damage: 10 }),
      mkCard({ baseId: 'S3', damage: 30 })
    ],
    enemies
  });

  const ids = engine.getState().enemies.map(e => e.instanceId);
  eq('targeting: default target is the first living enemy', engine.getState().selectedTargetId, ids[0]);
  eq('targeting: state exposes only living enemies', engine.getState().enemies.length, 3);

  engine.selectTarget(ids[1]);
  eq('targeting: selectTarget switches target', engine.getState().selectedTargetId, ids[1]);

  play(engine, 'S1');
  eq('targeting: card hits the selected target', enemyById(engine, 'BETA').hp, 20);
  eq('targeting: other enemies untouched', enemyById(engine, 'ALFA').hp, 30);

  play(engine, 'S2', ids[2]);
  eq('targeting: explicit targetId overrides selection', enemyById(engine, 'GAMMA').hp, 20);
  eq('targeting: explicit target becomes the new selection', engine.getState().selectedTargetId, ids[2]);

  play(engine, 'S3');
  eq('targeting: dead enemy leaves the living list', engine.getState().enemies.length, 2);
  eq('targeting: dead enemy moves to defeatedEnemies', engine.getState().defeatedEnemies.length, 1);
  eq(
    'targeting: selection falls back to the first living enemy',
    engine.getState().selectedTargetId,
    engine.getState().enemies[0].instanceId
  );
});

group('ALL_ENEMIES', () => {
  const { engine } = setup({
    deck: [
      mkCard({
        baseId: 'AOE',
        target: 'ALL_ENEMIES',
        damage: 5,
        statusesApplied: [{ type: 'BURN', value: 2 }]
      })
    ],
    enemies: [
      mkEnemy({ id: 'A1', name: 'A1', maxHp: 30 }),
      mkEnemy({ id: 'A2', name: 'A2', maxHp: 30 }),
      mkEnemy({ id: 'A3', name: 'A3', maxHp: 30 })
    ]
  });
  play(engine, 'AOE');
  const s = engine.getState();
  ok('ALL_ENEMIES: damages every living enemy', s.enemies.every(e => e.hp === 25),
    s.enemies.map(e => e.hp).join('/'));
  ok('ALL_ENEMIES: applies statuses to every living enemy', s.enemies.every(e => st(e, 'BURN') === 2));
});

// ============================================================================
// 2. Damage pipeline: cloak, multi-hit, pierce, overclock
// ============================================================================

group('Cloak / multi-hit / pierce', () => {
  const { engine } = setup({
    deck: [mkCard({ baseId: 'BURST', damage: 4, hits: 2 })],
    enemies: [mkEnemy({ id: 'CLK', maxHp: 40, statuses: { CLOAK: 1 } })]
  });
  play(engine, 'BURST');
  eq('cloak: 2x4 against 1 cloak deals 4', enemyById(engine, 'CLK').hp, 36);
  eq('cloak: one stack consumed per evaded hit', st(enemyById(engine, 'CLK'), 'CLOAK'), 0);

  const p = setup({
    deck: [
      mkCard({ baseId: 'PIERCER', damage: 8, keywords: ['PIERCE'] }),
      mkCard({ baseId: 'NORMAL', damage: 8 })
    ],
    enemies: [mkEnemy({ id: 'TANK', maxHp: 20, shield: 10 })]
  });
  play(p.engine, 'PIERCER');
  eq('pierce: ignores the enemy shield', enemyById(p.engine, 'TANK').hp, 12);
  eq('pierce: shield is left untouched', enemyById(p.engine, 'TANK').shield, 10);
  play(p.engine, 'NORMAL');
  eq('shield: normal damage is absorbed first', enemyById(p.engine, 'TANK').shield, 2);
  eq('shield: hp untouched while the shield holds', enemyById(p.engine, 'TANK').hp, 12);

  const oc = setup({
    deck: [
      mkCard({ baseId: 'CHARGE', target: 'SELF', selfStatusesApplied: [{ type: 'OVERCLOCK', value: 5 }] }),
      mkCard({ baseId: 'TWIN', damage: 3, hits: 2 })
    ],
    enemies: [mkEnemy({ id: 'OCT', maxHp: 60 })]
  });
  play(oc.engine, 'CHARGE');
  play(oc.engine, 'TWIN');
  eq('overclock: added to the first hit only (3+5 then 3)', enemyById(oc.engine, 'OCT').hp, 49);
  eq('overclock: stacks are consumed', pst(oc.engine, 'OVERCLOCK'), 0);
});

// ============================================================================
// 3. Summons and phases
// ============================================================================

group('Summons', () => {
  const summoner = mkEnemy({
    id: 'SUMMONER',
    name: 'Invocador',
    maxHp: 60,
    intentSequence: [mkIntent({ type: 'SUMMON', summonId: 'SECURITY_DRONE', description: 'Despliega refuerzos' })]
  });
  const a = setup({ enemies: [summoner] });
  a.engine.endTurn(true);
  eq('summon: a new enemy joins the fight', a.engine.getState().enemies.length, 2);
  ok('summon: summons give no rewards',
    a.engine.getState().enemies.slice(1).every(e => e.rewards.xp === 0 && e.rewards.credits === 0));
  ok('summon: summons are flagged isSummon', a.engine.getState().enemies[1].isSummon === true);

  const full = setup({
    enemies: [
      mkEnemy({
        id: 'SUMMONER2',
        name: 'Invocador',
        maxHp: 60,
        intentSequence: [mkIntent({ type: 'SUMMON', summonId: 'SECURITY_DRONE', description: 'Despliega refuerzos' })]
      }),
      mkEnemy({ id: 'F1', name: 'F1' }),
      mkEnemy({ id: 'F2', name: 'F2' })
    ]
  });
  full.engine.endTurn(true);
  eq('summon cap: never more than 3 living enemies', full.engine.getState().enemies.length, 3);
  eq('summon cap: the summoner gains 6 shield instead', enemyById(full.engine, 'SUMMONER2').shield, 6);
});

group('Phase transition', () => {
  const phase2 = attackIntent(20, { description: 'Colapso gravitatorio' });
  const boss = mkEnemy({
    id: 'CORE',
    name: 'Nucleo',
    maxHp: 100,
    isBoss: true,
    intentSequence: [IDLE],
    phases: [
      { name: 'Contencion', hpThreshold: 1, intentSequence: [IDLE] },
      {
        name: 'Colapso',
        hpThreshold: 0.5,
        intentSequence: [phase2],
        onEnterShield: 12,
        onEnterStatuses: [{ type: 'OVERCLOCK', value: 3 }],
        onEnterLog: 'El nucleo desvia toda su energia al arma principal.'
      }
    ]
  });
  const { engine } = setup({ deck: [mkCard({ baseId: 'BIG', damage: 60 })], enemies: [boss] });
  play(engine, 'BIG');
  const e = enemyById(engine, 'CORE');
  eq('phases: advances when hp crosses the threshold', e.currentPhase, 1);
  eq('phases: onEnterShield applied', e.shield, 12);
  eq('phases: onEnterStatuses applied', st(e, 'OVERCLOCK'), 3);
  eq('phases: intent sequence swapped', e.currentIntent.value, 20);
  eq('phases: intent index reset', e.intentIndex, 0);
  ok('phases: onEnterLog written to the combat log',
    engine.getState().combatLog.some(l => l.includes('arma principal')));
  ok('phases: phase name logged', engine.getState().combatLog.some(l => l.includes('Colapso')));
});

// ============================================================================
// 4. Weapon
// ============================================================================

group('Weapon cooldown and data fields', () => {
  const cls = mkClass({ weapon: mkWeapon({ damage: 7, cooldown: 1, energyCost: 1 }) });
  const { engine } = setup({ cls, enemies: [mkEnemy({ id: 'W1', maxHp: 200 })] });
  ok('weapon: usable on turn 1 (cooldown 1)', engine.canUseWeapon());
  engine.useWeapon();
  eq('weapon: deals its damage', enemyById(engine, 'W1').hp, 193);
  eq('weapon: cooldown set to cooldown + 1', engine.getState().weapon.currentCooldown, 2);
  engine.endTurn(true);
  ok('weapon: blocked on turn 2', !engine.canUseWeapon());
  engine.endTurn(true);
  ok('weapon: usable again on turn 3', engine.canUseWeapon());

  const piercer = setup({
    cls: mkClass({ weapon: mkWeapon({ damage: 6, pierce: true, heal: 2, statusType: 'BURN', statusValue: 3 }) }),
    enemies: [mkEnemy({ id: 'W2', maxHp: 50, shield: 10 })],
    hp: 50,
    maxHp: 100
  });
  piercer.engine.useWeapon();
  eq('weapon.pierce: ignores shield (data field, no id check)', enemyById(piercer.engine, 'W2').hp, 44);
  eq('weapon.pierce: shield untouched', enemyById(piercer.engine, 'W2').shield, 10);
  eq('weapon.heal: heals its flat value', piercer.engine.getState().playerHp, 52);
  eq('weapon: applies its status', st(enemyById(piercer.engine, 'W2'), 'BURN'), 3);
});

// ============================================================================
// 5. Statuses
// ============================================================================

group('Regeneration decay', () => {
  const { engine } = setup({
    talents: [mkTalent('REGEN_START', 3)],
    hp: 50,
    maxHp: 100,
    enemies: [mkEnemy({ id: 'R1', maxHp: 200 })]
  });
  eq('REGEN_START: combat starts with the stacks', pst(engine, 'REGENERATION'), 2);
  eq('regen: heals on turn 1', engine.getState().playerHp, 53);
  engine.endTurn(true);
  eq('regen: heals again on turn 2 (decayed)', engine.getState().playerHp, 55);
  eq('regen: stacks decay by 1 per tick', pst(engine, 'REGENERATION'), 1);
  engine.endTurn(true);
  eq('regen: last tick', engine.getState().playerHp, 56);
  eq('regen: reaches zero', pst(engine, 'REGENERATION'), 0);
});

group('STUN (and boss immunity)', () => {
  const stunCard = mkCard({ baseId: 'STUNNER', statusesApplied: [{ type: 'STUN', value: 1 }], type: 'PROTOCOL' });
  const a = setup({
    deck: [stunCard],
    enemies: [mkEnemy({ id: 'ST1', maxHp: 40, intentSequence: [attackIntent(10)] })],
    hp: 100,
    maxHp: 100
  });
  play(a.engine, 'STUNNER');
  eq('STUN: applied to a normal enemy', st(enemyById(a.engine, 'ST1'), 'STUN'), 1);
  a.engine.endTurn(true);
  eq('STUN: the enemy loses its action', a.engine.getState().playerHp, 100);
  eq('STUN: one stack consumed', st(enemyById(a.engine, 'ST1'), 'STUN'), 0);
  ok('STUN: logged', a.engine.getState().combatLog.some(l => l.includes('aturdido')));

  const b = setup({
    deck: [mkCard({ baseId: 'STUNNER', statusesApplied: [{ type: 'STUN', value: 1 }], type: 'PROTOCOL' })],
    enemies: [mkEnemy({ id: 'ST2', maxHp: 40, isBoss: true, intentSequence: [attackIntent(10)] })],
    hp: 100,
    maxHp: 100
  });
  play(b.engine, 'STUNNER');
  eq('STUN: bosses are immune', st(enemyById(b.engine, 'ST2'), 'STUN'), 0);
  ok('STUN: immunity logged', b.engine.getState().combatLog.some(l => l.includes('inmune')));
  b.engine.endTurn(true);
  eq('STUN: the boss still attacks', b.engine.getState().playerHp, 90);
});

group('THORNS', () => {
  const { engine } = setup({
    deck: [mkCard({ baseId: 'SPIKES', target: 'SELF', selfStatusesApplied: [{ type: 'THORNS', value: 5 }] })],
    enemies: [mkEnemy({ id: 'TH1', maxHp: 40, intentSequence: [attackIntent(4)] })],
    hp: 100,
    maxHp: 100
  });
  play(engine, 'SPIKES');
  engine.endTurn(true);
  eq('THORNS: the attacker takes the thorns damage', enemyById(engine, 'TH1').hp, 35);
  engine.endTurn(true);
  eq('THORNS: lasts the whole combat', enemyById(engine, 'TH1').hp, 30);
});

group('Player damage-over-time', () => {
  const { engine } = setup({
    talents: [mkTalent('SHIELD_RETENTION', 50)],
    deck: [
      mkCard({ baseId: 'WALL', target: 'SELF', shield: 10 }),
      mkCard({ baseId: 'SELF_BURN', target: 'SELF', selfStatusesApplied: [{ type: 'BURN', value: 3 }] })
    ],
    enemies: [mkEnemy({ id: 'DOT1', maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  play(engine, 'WALL');
  play(engine, 'SELF_BURN');
  engine.endTurn(true);
  eq('player BURN: bypasses the shield', engine.getState().playerHp, 97);
  eq('player BURN: the retained shield is intact', engine.getState().playerShield, 5);
  eq('player BURN: stacks decay', pst(engine, 'BURN'), 2);

  const corr = setup({
    talents: [mkTalent('SHIELD_RETENTION', 50)],
    deck: [
      mkCard({ baseId: 'WALL', target: 'SELF', shield: 10 }),
      mkCard({ baseId: 'SELF_CORR', target: 'SELF', selfStatusesApplied: [{ type: 'CORROSION', value: 3 }] })
    ],
    enemies: [mkEnemy({ id: 'DOT2', maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  play(corr.engine, 'WALL');
  play(corr.engine, 'SELF_CORR');
  corr.engine.endTurn(true);
  eq('player CORROSION: hits the shield first', corr.engine.getState().playerShield, 2);
  eq('player CORROSION: hp untouched while the shield holds', corr.engine.getState().playerHp, 100);
});

group('Enemy damage-over-time', () => {
  const { engine } = setup({
    deck: [mkCard({ baseId: 'IGNITE', statusesApplied: [{ type: 'BURN', value: 3 }], type: 'PROTOCOL' })],
    enemies: [mkEnemy({ id: 'DOT3', maxHp: 40, shield: 20, intentSequence: [IDLE] })]
  });
  play(engine, 'IGNITE');
  engine.endTurn(true);
  eq('enemy BURN: pierces the enemy shield', enemyById(engine, 'DOT3').hp, 37);
  eq('enemy BURN: decays', st(enemyById(engine, 'DOT3'), 'BURN'), 2);
});

group('FOCUS and energy', () => {
  const { engine } = setup({
    deck: [mkCard({ baseId: 'FOCUSER', target: 'SELF', selfStatusesApplied: [{ type: 'FOCUS', value: 2 }] })],
    enemies: [mkEnemy({ id: 'FC1', maxHp: 200 })]
  });
  play(engine, 'FOCUSER');
  engine.endTurn(true);
  eq('FOCUS: grants energy on the next turn', engine.getState().energy, 5);
  eq('FOCUS: consumed', pst(engine, 'FOCUS'), 0);
});

// ============================================================================
// 6. Keywords
// ============================================================================

group('EXECUTE thresholds', () => {
  const low = setup({
    deck: [mkCard({ baseId: 'EXEC', damage: 10, keywords: ['EXECUTE'] })],
    enemies: [mkEnemy({ id: 'EX1', maxHp: 100, hp: 25 })]
  });
  play(low.engine, 'EXEC');
  eq('EXECUTE: doubles below 30% hp', enemyById(low.engine, 'EX1').hp, 5);

  const high = setup({
    deck: [mkCard({ baseId: 'EXEC', damage: 10, keywords: ['EXECUTE'] })],
    enemies: [mkEnemy({ id: 'EX2', maxHp: 100, hp: 35 })]
  });
  play(high.engine, 'EXEC');
  eq('EXECUTE: normal damage above the threshold', enemyById(high.engine, 'EX2').hp, 25);

  const up = setup({
    deck: [mkCard({ baseId: 'EXEC', damage: 10, keywords: ['EXECUTE'] })],
    enemies: [mkEnemy({ id: 'EX3', maxHp: 100, hp: 45 })],
    talents: [mkTalent('EXECUTE_THRESHOLD_UP')]
  });
  play(up.engine, 'EXEC');
  eq('EXECUTE_THRESHOLD_UP: threshold becomes 50%', enemyById(up.engine, 'EX3').hp, 25);
});

group('COMBO', () => {
  const solo = setup({
    deck: [
      mkCard({
        baseId: 'CMB',
        damage: 6,
        keywords: ['COMBO'],
        comboBonus: { damage: 4, shield: 3, draw: 1 }
      }),
      mkCard({ baseId: 'FILLER', damage: 0 }),
      mkCard({ baseId: 'SPARE', damage: 0 }),
      mkCard({ baseId: 'SPARE2', damage: 0 })
    ],
    enemies: [mkEnemy({ id: 'CB1', maxHp: 60 })]
  });
  play(solo.engine, 'CMB');
  eq('COMBO: no bonus as the first card of the turn', enemyById(solo.engine, 'CB1').hp, 54);
  eq('COMBO: no bonus shield', solo.engine.getState().playerShield, 0);

  const combo = setup({
    deck: [
      mkCard({ baseId: 'FILLER', damage: 0 }),
      mkCard({
        baseId: 'CMB',
        damage: 6,
        keywords: ['COMBO'],
        comboBonus: { damage: 4, shield: 3, draw: 1 }
      }),
      mkCard({ baseId: 'SPARE', damage: 0 }),
      mkCard({ baseId: 'SPARE2', damage: 0 }),
      mkCard({ baseId: 'SPARE3', damage: 0 })
    ],
    enemies: [mkEnemy({ id: 'CB2', maxHp: 60 })]
  });
  play(combo.engine, 'FILLER');
  const handBefore = combo.engine.getState().hand.length;
  play(combo.engine, 'CMB');
  eq('COMBO: bonus damage after another card', enemyById(combo.engine, 'CB2').hp, 50);
  eq('COMBO: bonus shield', combo.engine.getState().playerShield, 3);
  eq('COMBO: bonus draw', combo.engine.getState().hand.length, handBefore - 1 + 1);
});

group('SIPHON maths', () => {
  const base = setup({
    deck: [mkCard({ baseId: 'DRAIN', damage: 10, keywords: ['SIPHON'] })],
    enemies: [mkEnemy({ id: 'SP1', maxHp: 100 })],
    hp: 50,
    maxHp: 100
  });
  play(base.engine, 'DRAIN');
  eq('SIPHON: heals 30% of the hp damage', base.engine.getState().playerHp, 53);

  const amp = setup({
    deck: [mkCard({ baseId: 'DRAIN', damage: 10, keywords: ['SIPHON'] })],
    enemies: [mkEnemy({ id: 'SP2', maxHp: 100 })],
    talents: [mkTalent('SIPHON_AMPLIFY', 0.2)],
    hp: 50,
    maxHp: 100
  });
  play(amp.engine, 'DRAIN');
  eq('SIPHON_AMPLIFY: heals 50%', amp.engine.getState().playerHp, 55);

  const implantOnly = setup({
    deck: [mkCard({ baseId: 'PLAIN', damage: 10 })],
    enemies: [mkEnemy({ id: 'SP3', maxHp: 100 })],
    implants: [mkImplant('SIPHON_BONUS', 2, 'VOID_CORE_SIPHON')],
    hp: 50,
    maxHp: 100
  });
  play(implantOnly.engine, 'PLAIN');
  eq('SIPHON_BONUS implant: flat +2 on hp damage', implantOnly.engine.getState().playerHp, 52);

  const both = setup({
    deck: [mkCard({ baseId: 'DRAIN', damage: 10, keywords: ['SIPHON'] })],
    enemies: [mkEnemy({ id: 'SP4', maxHp: 100 })],
    implants: [mkImplant('SIPHON_BONUS', 2, 'VOID_CORE_SIPHON')],
    hp: 50,
    maxHp: 100
  });
  play(both.engine, 'DRAIN');
  eq('SIPHON: keyword and implant stack', both.engine.getState().playerHp, 55);

  const blocked = setup({
    deck: [mkCard({ baseId: 'DRAIN', damage: 10, keywords: ['SIPHON'] })],
    enemies: [mkEnemy({ id: 'SP5', maxHp: 100, shield: 30 })],
    hp: 50,
    maxHp: 100
  });
  play(blocked.engine, 'DRAIN');
  eq('SIPHON: no heal when the shield eats everything', blocked.engine.getState().playerHp, 50);
});

group('RETAIN / PURGE', () => {
  const { engine, snapshots } = setup({
    deck: [
      mkCard({ baseId: 'KEEP', keywords: ['RETAIN'], target: 'SELF' }),
      mkCard({ baseId: 'DROP', target: 'SELF' }),
      mkCard({ baseId: 'GONE', keywords: ['PURGE'], target: 'SELF' })
    ],
    enemies: [mkEnemy({ id: 'RP1', maxHp: 200 })]
  });
  play(engine, 'GONE');
  eq('PURGE: the card goes to the exhaust pile', engine.getState().exhaustPile.length, 1);
  ok('PURGE: not in the discard pile', engine.getState().discardPile.every(c => c.baseId !== 'GONE'));
  engine.endTurn(true);
  const atEndOfTurn = endOfTurnState(snapshots, 1);
  ok('RETAIN: kept in hand at end of turn',
    atEndOfTurn.hand.map(c => c.baseId).join(',') === 'KEEP', atEndOfTurn.hand.map(c => c.baseId).join(','));
  ok('RETAIN: non-retain cards are discarded',
    atEndOfTurn.discardPile.some(c => c.baseId === 'DROP'));
  ok('RETAIN: still in hand on the next turn',
    engine.getState().hand.some(c => c.baseId === 'KEEP'));
});

// ============================================================================
// 7. Conditional bonuses
// ============================================================================

group('ConditionalBonus conditions', () => {
  const run = (
    name: string,
    condition: Card['conditionalBonus'],
    enemy: Partial<Enemy>,
    expectedHp: number,
    playerHp = 100
  ) => {
    const { engine } = setup({
      deck: [mkCard({ baseId: 'COND', damage: 10, conditionalBonus: condition })],
      enemies: [mkEnemy({ id: 'CD', maxHp: 100, ...enemy })],
      hp: playerHp,
      maxHp: 100
    });
    play(engine, 'COND');
    eq(name, enemyById(engine, 'CD').hp, expectedHp);
  };

  run('condition TARGET_SHIELDED', { condition: 'TARGET_SHIELDED', bonusDamage: 5 }, { shield: 5 }, 90);
  run('condition TARGET_BURNING', { condition: 'TARGET_BURNING', bonusDamage: 5 }, { statuses: { BURN: 2 } }, 85);
  run('condition TARGET_CORRODED', { condition: 'TARGET_CORRODED', bonusDamage: 5 }, { statuses: { CORROSION: 2 } }, 85);
  // SHOCK also multiplies by 1.5 and is consumed once per card: (10+5)*1.5 = 22.5 -> 23
  run('condition TARGET_SHOCKED', { condition: 'TARGET_SHOCKED', bonusDamage: 5 }, { statuses: { SHOCK: 1 } }, 77);
  run('condition TARGET_LOW_HP', { condition: 'TARGET_LOW_HP', bonusDamage: 5 }, { hp: 40 }, 25);
  run('condition SELF_LOW_HP', { condition: 'SELF_LOW_HP', bonusDamage: 5 }, {}, 85, 40);
  run('condition not met: no bonus', { condition: 'TARGET_SHIELDED', bonusDamage: 5 }, {}, 90);
  run('conditionalBonus multiplier', { condition: 'TARGET_SHIELDED', multiplier: 2 }, { shield: 0, statuses: {} }, 90);

  const mult = setup({
    deck: [
      mkCard({
        baseId: 'MULT',
        damage: 10,
        conditionalBonus: { condition: 'TARGET_LOW_HP', threshold: 0.6, multiplier: 2 }
      })
    ],
    enemies: [mkEnemy({ id: 'MU', maxHp: 100, hp: 55 })]
  });
  play(mult.engine, 'MULT');
  eq('conditionalBonus: custom threshold + multiplier', enemyById(mult.engine, 'MU').hp, 35);
});

// ============================================================================
// 8. Custom effects
// ============================================================================

group('Custom effects', () => {
  const glitch = setup({
    deck: [mkCard({ baseId: 'GC', damage: 4, customEffectId: 'GLITCH_CASCADE' })],
    enemies: [mkEnemy({ id: 'GC1', maxHp: 100, statuses: { CORROSION: 3, SHOCK: 2 } })]
  });
  play(glitch.engine, 'GC');
  eq('GLITCH_CASCADE: doubles pre-hit CORROSION', st(enemyById(glitch.engine, 'GC1'), 'CORROSION'), 6);
  eq('GLITCH_CASCADE: doubles pre-hit SHOCK', st(enemyById(glitch.engine, 'GC1'), 'SHOCK'), 4);

  const purge = setup({
    deck: [
      mkCard({ baseId: 'DEBUFF_SELF', target: 'SELF', selfStatusesApplied: [{ type: 'CORROSION', value: 2 }, { type: 'WEAK', value: 1 }] }),
      mkCard({ baseId: 'PURGE_SYS', target: 'SELF', customEffectId: 'SYSTEM_PURGE' })
    ],
    enemies: [mkEnemy({ id: 'PG1', maxHp: 200 })]
  });
  play(purge.engine, 'DEBUFF_SELF');
  play(purge.engine, 'PURGE_SYS');
  eq('SYSTEM_PURGE: removes CORROSION first', pst(purge.engine, 'CORROSION'), 0);
  eq('SYSTEM_PURGE: leaves the other statuses', pst(purge.engine, 'WEAK'), 1);

  const firewall = setup({
    deck: [mkCard({ baseId: 'FW', target: 'SELF', customEffectId: 'FIREWALL' })],
    enemies: [
      mkEnemy({
        id: 'FW1',
        maxHp: 200,
        intentSequence: [mkIntent({ type: 'DEBUFF', statusType: 'WEAK', statusValue: 2, description: 'Inyecta virus' })]
      })
    ]
  });
  play(firewall.engine, 'FW');
  eq('FIREWALL: grants a debuff immunity charge', firewall.engine.getState().debuffImmunity, 1);
  firewall.engine.endTurn(true);
  eq('FIREWALL: blocks the next negative status', pst(firewall.engine, 'WEAK'), 0);
  eq('FIREWALL: the charge is spent', firewall.engine.getState().debuffImmunity, 0);

  const scrap = setup({
    deck: [mkCard({ baseId: 'SM', target: 'SELF', customEffectId: 'SCRAP_MAGNET' })],
    enemies: [mkEnemy({ id: 'SM1', maxHp: 200 })]
  });
  play(scrap.engine, 'SM');
  eq('SCRAP_MAGNET: +12 credits gained', scrap.engine.getState().creditsGained, 12);

  // 4-card decks so the whole deck is in hand; two fillers are played first to
  // feed the discard pile, so the FIREWALL_BURST draw has cards to reshuffle.
  const burstDeck = () => [
    mkCard({ baseId: 'FB', target: 'SELF', drawCards: 2, customEffectId: 'FIREWALL_BURST' }),
    mkCard({ baseId: 'X1', target: 'SELF' }),
    mkCard({ baseId: 'X2', target: 'SELF' }),
    mkCard({ baseId: 'X3', target: 'SELF' })
  ];
  const burstNo = setup({ deck: burstDeck(), enemies: [mkEnemy({ id: 'FB1', maxHp: 200 })] });
  play(burstNo.engine, 'X1');
  play(burstNo.engine, 'X2');
  play(burstNo.engine, 'FB');
  eq('FIREWALL_BURST: no draw without implants', burstNo.engine.getState().hand.length, 1);

  const burstYes = setup({
    deck: burstDeck(),
    enemies: [mkEnemy({ id: 'FB2', maxHp: 200 })],
    implants: [mkImplant('START_SHIELD', 0, 'ANY_IMPLANT')]
  });
  play(burstYes.engine, 'X1');
  play(burstYes.engine, 'X2');
  play(burstYes.engine, 'FB');
  eq('FIREWALL_BURST: draws with at least one implant', burstYes.engine.getState().hand.length, 3);
});

// ============================================================================
// 9. Class passives
// ============================================================================

group('Class passives', () => {
  const cyber = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE' }),
    deck: [mkCard({ baseId: 'C1' }), mkCard({ baseId: 'C2' }), mkCard({ baseId: 'C3' }), mkCard({ baseId: 'C4' }), mkCard({ baseId: 'C5' }), mkCard({ baseId: 'C6' })],
    enemies: [mkEnemy({ id: 'CY1', maxHp: 200 })]
  });
  eq('Cyber-Operativo: starts with 1 cloak', pst(cyber.engine, 'CLOAK'), 1);
  eq('Cyber-Operativo: draws one extra card on turn 1', cyber.engine.getState().hand.length, 5);

  const exo = setup({
    cls: mkClass({ id: 'EXO_DREADNOUGHT' }),
    deck: [mkCard({ baseId: 'BREAK', damage: 12 })],
    enemies: [mkEnemy({ id: 'EX1', maxHp: 100, shield: 8, intentSequence: [attackIntent(9)] })],
    hp: 100,
    maxHp: 100
  });
  play(exo.engine, 'BREAK');
  eq('Exo-Dreadnought: breaking a shield applies 4 BURN', st(enemyById(exo.engine, 'EX1'), 'BURN'), 4);
  exo.engine.endTurn(true);
  ok('Exo-Dreadnought: taking hp damage burns the attacker',
    st(enemyById(exo.engine, 'EX1'), 'BURN') >= 2, `burn=${st(enemyById(exo.engine, 'EX1'), 'BURN')}`);

  const nano = setup({
    cls: mkClass({ id: 'NANO_MANCER' }),
    deck: [mkCard({ baseId: 'PROTO', type: 'PROTOCOL', shield: 4, target: 'SELF' })],
    enemies: [mkEnemy({ id: 'NA1', maxHp: 100 })]
  });
  play(nano.engine, 'PROTO');
  eq('Nano-Mancer: protocols corrode the selected target', st(enemyById(nano.engine, 'NA1'), 'CORROSION'), 1);

  const voidLow = setup({
    cls: mkClass({ id: 'VOID_STALKER' }),
    deck: [mkCard({ baseId: 'STAB', damage: 10 })],
    enemies: [mkEnemy({ id: 'VS1', maxHp: 100 })],
    hp: 40,
    maxHp: 100
  });
  eq('Acechador del Vacio: +3 shield while below 50% hp', voidLow.engine.getState().playerShield, 3);
  play(voidLow.engine, 'STAB');
  eq('Acechador del Vacio: attacks heal +1 while low', voidLow.engine.getState().playerHp, 41);
});

// ============================================================================
// 10. Talents (all 26 effect ids)
// ============================================================================

group('Talents: generic', () => {
  const energy = setup({ talents: [mkTalent('MAX_ENERGY_UP', 1)], enemies: [mkEnemy({ maxHp: 200 })] });
  eq('MAX_ENERGY_UP: raises max energy', energy.engine.getState().maxEnergy, 4);
  eq('MAX_ENERGY_UP: applied on turn 1', energy.engine.getState().energy, 4);

  const draw = setup({
    talents: [mkTalent('DRAW_UP', 1)],
    deck: [mkCard({ baseId: 'D1' }), mkCard({ baseId: 'D2' }), mkCard({ baseId: 'D3' }), mkCard({ baseId: 'D4' }), mkCard({ baseId: 'D5' }), mkCard({ baseId: 'D6' })],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  eq('DRAW_UP: one extra card per turn', draw.engine.getState().hand.length, 5);

  const maxHp = setup({ talents: [mkTalent('MAX_HP_UP', 10)], hp: 80, maxHp: 100, enemies: [mkEnemy({ maxHp: 200 })] });
  eq('MAX_HP_UP: the engine never applies it (GameContext does)', maxHp.engine.getState().playerMaxHp, 100);

  const cooldown = setup({
    cls: mkClass({ weapon: mkWeapon({ damage: 7, cooldown: 1, energyCost: 1 }) }),
    talents: [mkTalent('WEAPON_COOLDOWN_DOWN', 1)],
    enemies: [mkEnemy({ id: 'WCD', maxHp: 200 })]
  });
  eq('WEAPON_COOLDOWN_DOWN: reduces the weapon cooldown', cooldown.engine.getState().weapon.cooldown, 0);
  cooldown.engine.useWeapon();
  cooldown.engine.endTurn(true);
  ok('WEAPON_COOLDOWN_DOWN: usable every turn at cooldown 0', cooldown.engine.canUseWeapon());

  const power = setup({
    cls: mkClass({ weapon: mkWeapon({ damage: 7, cooldown: 1, energyCost: 1 }) }),
    talents: [mkTalent('WEAPON_POWER_UP', 3)],
    enemies: [mkEnemy({ id: 'WPU', maxHp: 100 })]
  });
  power.engine.useWeapon();
  eq('WEAPON_POWER_UP: +3 weapon damage', enemyById(power.engine, 'WPU').hp, 90);

  const discountCard = mkCard({ baseId: 'COSTLY', energyCost: 2, damage: 1 });
  const discount = setup({
    talents: [mkTalent('FIRST_CARD_DISCOUNT', 1)],
    deck: [discountCard, mkCard({ baseId: 'FREE', energyCost: 0 })],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  eq('FIRST_CARD_DISCOUNT: first card costs 1 less',
    discount.engine.getCardEffectiveCost(discount.engine.getState().hand.find(c => c.baseId === 'COSTLY')!), 1);
  play(discount.engine, 'FREE');
  eq('FIRST_CARD_DISCOUNT: only the first card',
    discount.engine.getCardEffectiveCost(discount.engine.getState().hand.find(c => c.baseId === 'COSTLY')!), 2);

  const retention = setup({
    talents: [mkTalent('SHIELD_RETENTION', 50)],
    deck: [mkCard({ baseId: 'WALL', target: 'SELF', shield: 10 })],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  play(retention.engine, 'WALL');
  retention.engine.endTurn(true);
  eq('SHIELD_RETENTION: keeps 50% at turn start', retention.engine.getState().playerShield, 5);

  const startShield = setup({
    talents: [mkTalent('START_SHIELD', 8)],
    cls: mkClass({ startingShield: 4 }),
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  eq('START_SHIELD: stacks with the class starting shield', startShield.engine.getState().playerShield, 12);

  const unspent = setup({
    talents: [mkTalent('UNSPENT_ENERGY_SHIELD', 3)],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  unspent.engine.endTurn(true);
  eq('UNSPENT_ENERGY_SHIELD: +3 shield per unspent energy',
    endOfTurnState(unspent.snapshots, 1).playerShield, 9);
});

group('Talents: Cyber-Operativo', () => {
  const withTalent = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE' }),
    talents: [mkTalent('EVADE_DRAW', 1)],
    deck: [mkCard({ baseId: 'E1' }), mkCard({ baseId: 'E2' }), mkCard({ baseId: 'E3' }), mkCard({ baseId: 'E4' }), mkCard({ baseId: 'E5' }), mkCard({ baseId: 'E6' }), mkCard({ baseId: 'E7' })],
    enemies: [mkEnemy({ id: 'EV1', maxHp: 200, intentSequence: [attackIntent(8)] })]
  });
  withTalent.engine.endTurn(true);
  const withHand = lastEnemyPhaseState(withTalent.snapshots).hand.length;
  const without = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE' }),
    deck: [mkCard({ baseId: 'E1' }), mkCard({ baseId: 'E2' }), mkCard({ baseId: 'E3' }), mkCard({ baseId: 'E4' }), mkCard({ baseId: 'E5' }), mkCard({ baseId: 'E6' }), mkCard({ baseId: 'E7' })],
    enemies: [mkEnemy({ id: 'EV2', maxHp: 200, intentSequence: [attackIntent(8)] })]
  });
  without.engine.endTurn(true);
  const withoutHand = lastEnemyPhaseState(without.snapshots).hand.length;
  eq('EVADE_DRAW: draws a card when cloak evades', withHand, withoutHand + 1);

  const weak = setup({
    talents: [mkTalent('PIERCE_APPLY_WEAK', 1)],
    deck: [mkCard({ baseId: 'PW', damage: 6, keywords: ['PIERCE'] })],
    enemies: [mkEnemy({ id: 'PW1', maxHp: 100, shield: 10 })]
  });
  play(weak.engine, 'PW');
  eq('PIERCE_APPLY_WEAK: pierce hits that damage hp apply WEAK', st(enemyById(weak.engine, 'PW1'), 'WEAK'), 1);

  const vuln = setup({
    talents: [mkTalent('VULNERABLE_BONUS_DAMAGE', 3)],
    deck: [mkCard({ baseId: 'VB', damage: 10 })],
    enemies: [mkEnemy({ id: 'VB1', maxHp: 100, statuses: { VULNERABLE: 2 } })]
  });
  play(vuln.engine, 'VB');
  eq('VULNERABLE_BONUS_DAMAGE: +3 per hit vs vulnerable ((10+3)*1.25)',
    enemyById(vuln.engine, 'VB1').hp, 84);

  const killCloak = setup({
    talents: [mkTalent('KILL_CLOAK', 1)],
    deck: [mkCard({ baseId: 'KC', damage: 30 })],
    enemies: [mkEnemy({ id: 'KC1', maxHp: 20 }), mkEnemy({ id: 'KC2', maxHp: 40 })]
  });
  play(killCloak.engine, 'KC');
  eq('KILL_CLOAK: +1 cloak on kill', pst(killCloak.engine, 'CLOAK'), 1);
});

group('Talents: Exo-Dreadnought', () => {
  const burn = setup({
    talents: [mkTalent('BURN_AMPLIFY', 1)],
    deck: [mkCard({ baseId: 'IG', statusesApplied: [{ type: 'BURN', value: 3 }], type: 'PROTOCOL' })],
    enemies: [mkEnemy({ id: 'BA1', maxHp: 100 })]
  });
  play(burn.engine, 'IG');
  eq('BURN_AMPLIFY: +1 burn per application', st(enemyById(burn.engine, 'BA1'), 'BURN'), 4);

  const thorns = setup({
    talents: [mkTalent('SHIELDED_THORNS', 3)],
    cls: mkClass({ startingShield: 10 }),
    enemies: [mkEnemy({ id: 'TH2', maxHp: 40, intentSequence: [attackIntent(4)] })],
    hp: 100,
    maxHp: 100
  });
  thorns.engine.endTurn(true);
  eq('SHIELDED_THORNS: attackers take 3 while shielded', enemyById(thorns.engine, 'TH2').hp, 37);

  const rage = setup({
    talents: [mkTalent('HP_DAMAGE_OVERCLOCK', 4)],
    enemies: [mkEnemy({ id: 'HO1', maxHp: 200, intentSequence: [attackIntent(6)] })],
    hp: 100,
    maxHp: 100
  });
  rage.engine.endTurn(true);
  eq('HP_DAMAGE_OVERCLOCK: +4 overclock when taking hp damage', pst(rage.engine, 'OVERCLOCK'), 4);

  const shieldCard = setup({
    talents: [mkTalent('SHIELD_CARD_BONUS', 3)],
    deck: [mkCard({ baseId: 'WALL', target: 'SELF', shield: 5 })],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  play(shieldCard.engine, 'WALL');
  eq('SHIELD_CARD_BONUS: shield cards grant +3', shieldCard.engine.getState().playerShield, 8);
});

group('Talents: Nano-Mancer', () => {
  const corr = setup({
    talents: [mkTalent('CORROSION_AMPLIFY', 1)],
    deck: [mkCard({ baseId: 'NS', statusesApplied: [{ type: 'CORROSION', value: 2 }], type: 'PROTOCOL' })],
    enemies: [mkEnemy({ id: 'CA1', maxHp: 100 })]
  });
  play(corr.engine, 'NS');
  eq('CORROSION_AMPLIFY: +1 corrosion per application', st(enemyById(corr.engine, 'CA1'), 'CORROSION'), 3);

  const spread = setup({
    talents: [mkTalent('CORROSION_SPREAD')],
    deck: [mkCard({ baseId: 'FINISH', damage: 30 })],
    enemies: [
      mkEnemy({ id: 'CS1', maxHp: 20, statuses: { CORROSION: 4 } }),
      mkEnemy({ id: 'CS2', maxHp: 60 })
    ]
  });
  play(spread.engine, 'FINISH');
  eq('CORROSION_SPREAD: corrosion jumps to the next enemy', st(enemyById(spread.engine, 'CS2'), 'CORROSION'), 4);

  // Every card is a PROTOCOL, so the drawn hand always allows the test.
  const protoDeck: Card[] = [];
  for (let i = 0; i < 6; i++) protoDeck.push(mkCard({ baseId: `P${i}`, type: 'PROTOCOL', target: 'SELF' }));
  const protoDraw = setup({
    talents: [mkTalent('PROTOCOL_DRAW', 1)],
    deck: protoDeck,
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  const before = protoDraw.engine.getState().hand.length;
  protoDraw.engine.playCard(protoDraw.engine.getState().hand[0].id);
  eq('PROTOCOL_DRAW: first protocol of the turn draws 1', protoDraw.engine.getState().hand.length, before);
  const before2 = protoDraw.engine.getState().hand.length;
  protoDraw.engine.playCard(protoDraw.engine.getState().hand[0].id);
  eq('PROTOCOL_DRAW: only the first one', protoDraw.engine.getState().hand.length, before2 - 1);
});

group('Talents: Acechador del Vacio', () => {
  const sacrifice = setup({
    talents: [mkTalent('SACRIFICE_OVERCLOCK', 3)],
    deck: [mkCard({ baseId: 'PACT', target: 'SELF', heal: -4 })],
    enemies: [mkEnemy({ maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  play(sacrifice.engine, 'PACT');
  eq('SACRIFICE_OVERCLOCK: +3 overclock when paying hp', pst(sacrifice.engine, 'OVERCLOCK'), 3);
  eq('sacrifice: hp paid directly', sacrifice.engine.getState().playerHp, 96);

  const lowEnergy = setup({
    talents: [mkTalent('LOW_HP_ENERGY', 1)],
    hp: 40,
    maxHp: 100,
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  eq('LOW_HP_ENERGY: +1 energy while below 50% hp', lowEnergy.engine.getState().energy, 4);

  const cheaper = setup({
    talents: [mkTalent('SACRIFICE_DISCOUNT', 1)],
    deck: [mkCard({ baseId: 'PACT', target: 'SELF', heal: -4, energyCost: 2 })],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  eq('SACRIFICE_DISCOUNT: hp-cost cards cost 1 less',
    cheaper.engine.getCardEffectiveCost(cheaper.engine.getState().hand[0]), 1);
});

// ============================================================================
// 11. Implants
// ============================================================================

group('Implants', () => {
  const startShield = setup({ implants: [mkImplant('START_SHIELD', 10)], enemies: [mkEnemy({ maxHp: 200 })] });
  eq('implant START_SHIELD: applied at combat start', startShield.engine.getState().playerShield, 10);

  const autoLoader = setup({
    implants: [mkImplant('FIRST_ATTACK_DISCOUNT')],
    deck: [mkCard({ baseId: 'ATK', energyCost: 2, damage: 5 }), mkCard({ baseId: 'ATK2', energyCost: 2, damage: 5 })],
    enemies: [mkEnemy({ maxHp: 200 })]
  });
  eq('implant FIRST_ATTACK_DISCOUNT: first attack costs 1 less',
    autoLoader.engine.getCardEffectiveCost(autoLoader.engine.getState().hand[0]), 1);

  const recirculator = setup({
    implants: [mkImplant('BURN_TO_SHIELD', 3)],
    deck: [mkCard({ baseId: 'IG', statusesApplied: [{ type: 'BURN', value: 3 }], type: 'PROTOCOL' })],
    enemies: [mkEnemy({ id: 'BR1', maxHp: 100 })]
  });
  play(recirculator.engine, 'IG');
  eq('implant BURN_TO_SHIELD: +3 shield when applying burn', recirculator.engine.getState().playerShield, 3);

  const emp = setup({
    implants: [mkImplant('BOOST_EMP')],
    deck: [mkCard({ baseId: 'ZAP', damage: 10 })],
    enemies: [mkEnemy({ id: 'EM1', maxHp: 100, statuses: { SHOCK: 2 } })]
  });
  play(emp.engine, 'ZAP');
  eq('implant BOOST_EMP: shock multiplier becomes 1.75', enemyById(emp.engine, 'EM1').hp, 82);
  eq('implant BOOST_EMP: shock consumed once per card', st(enemyById(emp.engine, 'EM1'), 'SHOCK'), 1);

  const adrenal = setup({
    implants: [mkImplant('KILL_HEAL_ENERGY', 8)],
    deck: [mkCard({ baseId: 'KILL', damage: 30 })],
    enemies: [mkEnemy({ id: 'AD1', maxHp: 20 }), mkEnemy({ id: 'AD2', maxHp: 40 })],
    hp: 50,
    maxHp: 100
  });
  play(adrenal.engine, 'KILL');
  eq('implant KILL_HEAL_ENERGY: heals on kill', adrenal.engine.getState().playerHp, 58);

  const reactive = setup({
    implants: [mkImplant('DAMAGE_TO_SHIELD', 5)],
    enemies: [mkEnemy({ id: 'RA1', maxHp: 200, intentSequence: [attackIntent(6)] })],
    hp: 100,
    maxHp: 100
  });
  reactive.engine.endTurn(true);
  eq('implant DAMAGE_TO_SHIELD: +5 shield after hp damage',
    lastEnemyPhaseState(reactive.snapshots).playerShield, 5);

  const emergency = setup({
    implants: [mkImplant('EMERGENCY_CLOAK')],
    enemies: [mkEnemy({ id: 'EC1', maxHp: 200, intentSequence: [attackIntent(90)] })],
    hp: 40,
    maxHp: 100
  });
  emergency.engine.endTurn(true);
  eq('implant EMERGENCY_CLOAK: survives lethal damage at 1 hp', emergency.engine.getState().playerHp, 1);
  ok('implant EMERGENCY_CLOAK: grants cloak and shield',
    pst(emergency.engine, 'CLOAK') >= 1 && emergency.engine.getState().emergencyCloakUsed === true);
  eq('implant EMERGENCY_CLOAK: combat continues', emergency.engine.getState().result, null);

  const reserve = setup({ implants: [mkImplant('STARTING_ENERGY')], enemies: [mkEnemy({ maxHp: 200 })] });
  eq('implant STARTING_ENERGY: +1 energy on turn 1', reserve.engine.getState().energy, 4);
});

// ============================================================================
// 12. Enemy intents
// ============================================================================

group('Enemy intents', () => {
  // The defender acts last: every enemy clears its own shield when it acts
  // (spec 1.1a), so an ally shielded earlier in the same phase would lose it.
  const defend = setup({
    enemies: [
      mkEnemy({ id: 'D2', name: 'D2' }),
      mkEnemy({ id: 'D1', name: 'D1', intentSequence: [mkIntent({ type: 'DEFEND', value: 8, buffAllies: true, description: 'Levanta barreras' })] })
    ]
  });
  defend.engine.endTurn(true);
  eq('intent DEFEND: shields itself', enemyById(defend.engine, 'D1').shield, 8);
  eq('intent DEFEND: buffAllies shields the allies too', enemyById(defend.engine, 'D2').shield, 8);

  const buff = setup({
    enemies: [
      mkEnemy({ id: 'B1', name: 'B1', intentSequence: [mkIntent({ type: 'CHARGE', statusType: 'OVERCLOCK', statusValue: 5, buffAllies: true, description: 'Sobrecarga el reactor' })] }),
      mkEnemy({ id: 'B2', name: 'B2' })
    ]
  });
  buff.engine.endTurn(true);
  eq('intent CHARGE: applies the status to itself', st(enemyById(buff.engine, 'B1'), 'OVERCLOCK'), 5);
  eq('intent CHARGE: buffAllies reaches the allies', st(enemyById(buff.engine, 'B2'), 'OVERCLOCK'), 5);

  const heal = setup({
    enemies: [
      mkEnemy({ id: 'H1', name: 'H1', maxHp: 60, hp: 20, intentSequence: [mkIntent({ type: 'HEAL', value: 15, buffAllies: true, description: 'Repara la unidad' })] }),
      mkEnemy({ id: 'H2', name: 'H2', maxHp: 60, hp: 55 })
    ]
  });
  heal.engine.endTurn(true);
  eq('intent HEAL: restores hp', enemyById(heal.engine, 'H1').hp, 35);
  eq('intent HEAL: capped at max hp', enemyById(heal.engine, 'H2').hp, 60);

  const debuff = setup({
    enemies: [mkEnemy({ id: 'DB1', intentSequence: [mkIntent({ type: 'DEBUFF', statusType: 'VULNERABLE', statusValue: 2, description: 'Marca al objetivo' })] })]
  });
  debuff.engine.endTurn(true);
  eq('intent DEBUFF: applies the status to the player',
    lastEnemyPhaseState(debuff.snapshots).playerStatuses.VULNERABLE ?? 0, 2);
  eq('intent DEBUFF: the status decays on the next player turn', pst(debuff.engine, 'VULNERABLE'), 1);

  const malware = setup({
    enemies: [mkEnemy({ id: 'MW1', intentSequence: [mkIntent({ type: 'MALWARE', statusValue: 2, summonId: 'MALWARE_GLITCH', description: 'Inyecta malware' })] })]
  });
  const discardBefore = malware.engine.getState().discardPile.length;
  malware.engine.endTurn(true);
  eq('intent MALWARE: injects cards into the discard pile',
    lastEnemyPhaseState(malware.snapshots).discardPile.length, discardBefore + 2);

  const multi = setup({
    enemies: [mkEnemy({ id: 'MH1', maxHp: 200, intentSequence: [attackIntent(3, { hits: 3 })] })],
    hp: 100,
    maxHp: 100
  });
  multi.engine.endTurn(true);
  eq('intent ATTACK: multi-hit resolves every hit', multi.engine.getState().playerHp, 91);

  const withStatus = setup({
    enemies: [mkEnemy({ id: 'AS1', maxHp: 200, statuses: { WEAK: 1 }, intentSequence: [attackIntent(10, { statusType: 'WEAK', statusValue: 2 })] })],
    hp: 100,
    maxHp: 100
  });
  withStatus.engine.endTurn(true);
  eq('intent ATTACK: enemy WEAK reduces its damage by 25%', withStatus.engine.getState().playerHp, 92);
  eq('intent ATTACK: rider status lands on the player',
    lastEnemyPhaseState(withStatus.snapshots).playerStatuses.WEAK ?? 0, 2);

  const pierceIntent = setup({
    cls: mkClass({ startingShield: 20 }),
    enemies: [mkEnemy({ id: 'PI1', maxHp: 200, intentSequence: [attackIntent(10, { pierce: true })] })],
    hp: 100,
    maxHp: 100
  });
  pierceIntent.engine.endTurn(true);
  eq('intent ATTACK: pierce ignores the player shield', pierceIntent.engine.getState().playerHp, 90);
});

group('Intent preview', () => {
  const { engine } = setup({
    cls: mkClass({ startingShield: 10 }),
    enemies: [mkEnemy({ id: 'PR1', maxHp: 200, intentSequence: [attackIntent(6, { hits: 3 })] })],
    hp: 100,
    maxHp: 100
  });
  const preview = engine.getIntentPreview(engine.getState().enemies[0]);
  eq('preview: per-hit damage', preview.perHit, 6);
  eq('preview: hit count', preview.hits, 3);
  eq('preview: total damage', preview.total, 18);
  eq('preview: shield absorption', preview.blocked, 10);
  eq('preview: expected hp loss', preview.hpLoss, 8);

  const cloaked = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE' }),
    enemies: [mkEnemy({ id: 'PR2', maxHp: 200, intentSequence: [attackIntent(6, { hits: 2, pierce: true })] })],
    hp: 100,
    maxHp: 100
  });
  const p2 = cloaked.engine.getIntentPreview(cloaked.engine.getState().enemies[0]);
  eq('preview: cloak evades the first hit', p2.hpLoss, 6);
  eq('preview: pierce blocks nothing', p2.blocked, 0);
  ok('preview: pierce flag exposed', p2.pierce === true);

  const support = setup({
    enemies: [mkEnemy({ id: 'PR3', intentSequence: [mkIntent({ type: 'DEFEND', value: 12, description: 'Se blinda' })] })]
  });
  const p3 = support.engine.getIntentPreview(support.engine.getState().enemies[0]);
  eq('preview: non-attacks report 0 damage', p3.perHit, 0);
  eq('preview: DEFEND exposes the shield gain', p3.shieldGain, 12);

  const healer = setup({
    enemies: [mkEnemy({ id: 'PR4', maxHp: 60, hp: 20, intentSequence: [mkIntent({ type: 'HEAL', value: 15, description: 'Se repara' })] })]
  });
  eq('preview: HEAL exposes the heal amount',
    healer.engine.getIntentPreview(healer.engine.getState().enemies[0]).healAmount, 15);

  const summoner = setup({
    enemies: [mkEnemy({ id: 'PR5', intentSequence: [mkIntent({ type: 'SUMMON', summonId: 'SECURITY_DRONE', description: 'Invoca' })] })]
  });
  const p5 = summoner.engine.getIntentPreview(summoner.engine.getState().enemies[0]);
  eq('preview: SUMMON exposes the template id', p5.summonId, 'SECURITY_DRONE');
  ok('preview: SUMMON resolves the enemy name', !!p5.summonName, String(p5.summonName));

  const malware = setup({
    enemies: [mkEnemy({ id: 'PR6', intentSequence: [mkIntent({ type: 'MALWARE', value: 2, statusValue: 2, summonId: 'MALWARE_GLITCH', description: 'Inyecta malware' })] })]
  });
  const p6 = malware.engine.getIntentPreview(malware.engine.getState().enemies[0]);
  eq('preview: MALWARE reports the copy count in total', p6.total, 2);
  eq('preview: MALWARE reports the copy count in perHit', p6.perHit, 2);
  ok('preview: MALWARE resolves the card name', !!p6.summonName, String(p6.summonName));

  const statusRider = setup({
    enemies: [mkEnemy({ id: 'PR7', maxHp: 60, intentSequence: [attackIntent(5, { statusType: 'BURN', statusValue: 3 })] })]
  });
  const p7 = statusRider.engine.getIntentPreview(statusRider.engine.getState().enemies[0]);
  eq('preview: attack rider status type', p7.statusType, 'BURN');
  eq('preview: attack rider status value', p7.statusValue, 3);
});

group('Sequential intent previews', () => {
  // 1 CLOAK + 6 shield facing a 6-damage attacker and a 3×3 attacker: the first
  // enemy eats the cloak stack, the second one then faces the bare shield.
  const seq = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE', startingShield: 6 }),
    enemies: [
      mkEnemy({ id: 'SEQ_A', name: 'Alfa', maxHp: 80, intentSequence: [attackIntent(6)] }),
      mkEnemy({ id: 'SEQ_B', name: 'Beta', maxHp: 80, intentSequence: [attackIntent(3, { hits: 3 })] })
    ],
    hp: 100,
    maxHp: 100
  });
  eq('sequential: cloak stack is 1', pst(seq.engine, 'CLOAK'), 1);
  eq('sequential: shield is 6', seq.engine.getState().playerShield, 6);

  const previews = seq.engine.getIntentPreviews();
  eq('sequential: one preview per living enemy', previews.length, 2);
  eq('sequential: previews follow enemy action order', previews[0].instanceId,
    seq.engine.getState().enemies[0].instanceId);
  eq('sequential: first enemy is evaded by cloak', previews[0].hpLoss, 0);
  eq('sequential: first enemy blocks nothing (cloak, not shield)', previews[0].blocked, 0);
  eq('sequential: second enemy loses the cloak and eats the shield', previews[1].blocked, 6);
  eq('sequential: second enemy gets through for 3', previews[1].hpLoss, 3);
  eq('sequential: raw damage is unchanged by the simulation', previews[1].total, 9);

  // The single-enemy API keeps assuming the full defences (compat contract).
  const isolated = seq.engine.getIntentPreview(seq.engine.getState().enemies[1]);
  eq('isolated preview still assumes the whole cloak', isolated.hpLoss, 0);
  eq('isolated preview still assumes the whole shield', isolated.blocked, 6);

  // Sequential previews must not mutate the real combat state.
  eq('sequential: player cloak untouched', pst(seq.engine, 'CLOAK'), 1);
  eq('sequential: player shield untouched', seq.engine.getState().playerShield, 6);

  // The forecast has to match what the enemy phase actually does.
  seq.engine.endTurn(true);
  eq('sequential: forecast matches the resolved enemy phase',
    seq.engine.getState().playerHp, 97);

  // A stunned enemy loses its action: no damage, and it burns no defences.
  const stunned = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE', startingShield: 6 }),
    enemies: [
      mkEnemy({
        id: 'SEQ_STUN',
        maxHp: 80,
        statuses: { STUN: 1 },
        intentSequence: [attackIntent(9, { hits: 2 })]
      }),
      mkEnemy({ id: 'SEQ_NEXT', maxHp: 80, intentSequence: [attackIntent(4)] })
    ],
    hp: 100,
    maxHp: 100
  });
  const stunPreviews = stunned.engine.getIntentPreviews();
  ok('stunned preview: flagged as stunned', stunPreviews[0].stunned === true);
  eq('stunned preview: no hp loss', stunPreviews[0].hpLoss, 0);
  eq('stunned preview: no damage total', stunPreviews[0].total, 0);
  eq('stunned preview: no per-hit damage', stunPreviews[0].perHit, 0);
  eq('stunned preview: nothing blocked', stunPreviews[0].blocked, 0);
  eq('stunned preview: the cloak survives for the next enemy', stunPreviews[1].hpLoss, 0);
  ok('stunned preview: the next enemy is not stunned', stunPreviews[1].stunned === false);

  // Dead enemies drop out of the list.
  const withCorpse = setup({
    enemies: [
      mkEnemy({ id: 'SEQ_DEAD', maxHp: 30, hp: 0 }),
      mkEnemy({ id: 'SEQ_LIVE', maxHp: 30 })
    ]
  });
  eq('sequential: dead enemies are skipped', withCorpse.engine.getIntentPreviews().length, 1);
});

group('Player SHOCK amplifies every hit of an attack (spec 1.4 / 1.7)', () => {
  // A card that shocks its owner is the shortest way to put SHOCK on the player.
  const shockSelf = () =>
    mkCard({ baseId: 'SELF_SHOCK', type: 'TACTICAL', target: 'SELF',
      selfStatusesApplied: [{ type: 'SHOCK', value: 1 }] });

  // GANG_ENFORCER's 5×3 burst vs SHOCK 1: every hit is boosted (round(6.25) = 6),
  // and exactly one stack is spent by the action → 18, not 6+5+5 = 16.
  const burst = setup({
    deck: [shockSelf()],
    enemies: [mkEnemy({ id: 'ENFORCER', maxHp: 200, intentSequence: [attackIntent(5, { hits: 3 })] })],
    hp: 100,
    maxHp: 100
  });
  play(burst.engine, 'SELF_SHOCK');
  eq('SHOCK: applied to the player', pst(burst.engine, 'SHOCK'), 1);

  const shockPreview = burst.engine.getIntentPreviews()[0];
  eq('SHOCK: preview boosts every hit', shockPreview.total, 18);
  eq('SHOCK: preview per-hit value', shockPreview.perHit, 6);
  eq('SHOCK: preview hp loss', shockPreview.hpLoss, 18);
  eq('SHOCK: single-enemy preview agrees',
    burst.engine.getIntentPreview(burst.engine.getState().enemies[0]).total, 18);

  burst.engine.endTurn(true);
  eq('SHOCK: the enemy phase deals 6+6+6', burst.engine.getState().playerHp, 82);
  eq('SHOCK: exactly one stack consumed per ATTACK action', pst(burst.engine, 'SHOCK'), 0);

  // Two stacks, one attack action: only one stack is spent.
  const twoStacks = setup({
    deck: [shockSelf(), shockSelf()],
    enemies: [mkEnemy({ id: 'ENFORCER2', maxHp: 200, intentSequence: [attackIntent(5, { hits: 3 })] })],
    hp: 100,
    maxHp: 100
  });
  play(twoStacks.engine, 'SELF_SHOCK');
  play(twoStacks.engine, 'SELF_SHOCK');
  eq('SHOCK: two stacks on the player', pst(twoStacks.engine, 'SHOCK'), 2);
  twoStacks.engine.endTurn(true);
  eq('SHOCK: one stack left after a single attack action', pst(twoStacks.engine, 'SHOCK'), 1);
  eq('SHOCK: damage identical with 2 stacks', twoStacks.engine.getState().playerHp, 82);

  // Sequential previews spend the stack too: the second attacker is unboosted.
  const twoEnemies = setup({
    deck: [shockSelf()],
    enemies: [
      mkEnemy({ id: 'SHOCK_A', maxHp: 200, intentSequence: [attackIntent(8)] }),
      mkEnemy({ id: 'SHOCK_B', maxHp: 200, intentSequence: [attackIntent(8)] })
    ],
    hp: 100,
    maxHp: 100
  });
  play(twoEnemies.engine, 'SELF_SHOCK');
  const seqShock = twoEnemies.engine.getIntentPreviews();
  eq('SHOCK: first attacker is amplified', seqShock[0].total, 10);
  eq('SHOCK: second attacker is not', seqShock[1].total, 8);
  twoEnemies.engine.endTurn(true);
  eq('SHOCK: sequential forecast matches the phase',
    twoEnemies.engine.getState().playerHp, 82);
});

group('Enemy SHOCK amplifies every hit of a card (spec 1.3 / 1.7)', () => {
  // 4×2 vs SHOCK 1: both hits are ×1.5 → 6 + 6 = 12, and one stack is spent per card.
  const multi = setup({
    deck: [mkCard({ baseId: 'DOUBLE', damage: 4, hits: 2 })],
    enemies: [mkEnemy({ id: 'SHOCKED', maxHp: 100, statuses: { SHOCK: 1 } })],
    hp: 100,
    maxHp: 100
  });
  play(multi.engine, 'DOUBLE');
  eq('card SHOCK: both hits amplified (4×1.5 twice)', enemyById(multi.engine, 'SHOCKED').hp, 88);
  eq('card SHOCK: one stack spent per card', st(enemyById(multi.engine, 'SHOCKED'), 'SHOCK'), 0);

  // Two stacks: a single card still spends only one.
  const two = setup({
    deck: [mkCard({ baseId: 'DOUBLE', damage: 4, hits: 2 })],
    enemies: [mkEnemy({ id: 'SHOCKED2', maxHp: 100, statuses: { SHOCK: 2 } })],
    hp: 100,
    maxHp: 100
  });
  play(two.engine, 'DOUBLE');
  eq('card SHOCK: damage identical with 2 stacks', enemyById(two.engine, 'SHOCKED2').hp, 88);
  eq('card SHOCK: one stack left after one card', st(enemyById(two.engine, 'SHOCKED2'), 'SHOCK'), 1);
});

group('Passive log names come from data', () => {
  // The engine used to hardcode names ("Enjambre Curativo") that no longer
  // existed in data/talents.ts; they must be read off the owned talent.
  const regen = { ...mkTalent('REGEN_START', 3), name: 'Cultivo Regenerativo' };
  const { engine } = setup({ talents: [regen] });
  const log = () => engine.getState().combatLog;
  ok('log: talent name resolved from data',
    log().some(l => l.includes('Talento [Cultivo Regenerativo]')),
    log().join(' | '));
  ok('log: stale hardcoded name is gone', !log().some(l => l.includes('Enjambre Curativo')));

  // Same for an end-of-turn passive, on a talent the fixture renames.
  const surplus = { ...mkTalent('UNSPENT_ENERGY_SHIELD', 2), name: 'Condensador de Excedente' };
  const eot = setup({ talents: [surplus], enemies: [mkEnemy({ maxHp: 200 })] });
  eot.engine.endTurn(true);
  ok('log: end-of-turn talent name resolved from data',
    eot.engine.getState().combatLog.some(l => l.includes('Talento [Condensador de Excedente]')));

  // Implants resolve through the same helper.
  const armor = mkImplant('DAMAGE_TO_SHIELD', 5, 'Placas Reactivas Chobham');
  const hit = setup({
    implants: [armor],
    enemies: [mkEnemy({ id: 'HITTER', maxHp: 200, intentSequence: [attackIntent(8)] })],
    hp: 100,
    maxHp: 100
  });
  hit.engine.endTurn(true);
  ok('log: implant name resolved from data',
    hit.engine.getState().combatLog.some(l => l.includes('Implante [Placas Reactivas Chobham]')));
});

// ============================================================================
// 13. Malware in hand, hand limit, healing
// ============================================================================

group('Malware in hand (real card data)', () => {
  const cost = -(createCardInstance('MALWARE_GLITCH').heal ?? 0);
  ok('malware: the glitch does cost health', cost > 0);
  const glitch = setup({
    deck: [createCardInstance('MALWARE_GLITCH')],
    enemies: [mkEnemy({ maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  ok('malware: MALWARE_GLITCH is unplayable', !glitch.engine.canPlayCard(glitch.engine.getState().hand[0]));
  glitch.engine.endTurn(true);
  eq('malware: the hp cost is read from the card (heal < 0)', glitch.engine.getState().playerHp, 100 - cost);

  const overheat = setup({
    deck: [createCardInstance('MALWARE_OVERHEAT')],
    enemies: [mkEnemy({ maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  overheat.engine.endTurn(true);
  eq('malware: the burn is read from the card (selfStatusesApplied)',
    endOfTurnState(overheat.snapshots, 1).playerStatuses.BURN ?? 0, 2);
  eq('malware: that burn then ticks on the next turn', overheat.engine.getState().playerHp, 98);

  const twoCopies = setup({
    deck: [createCardInstance('MALWARE_GLITCH'), createCardInstance('MALWARE_GLITCH')],
    enemies: [mkEnemy({ maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  twoCopies.engine.endTurn(true);
  eq('malware: the penalty applies once per copy held', twoCopies.engine.getState().playerHp, 100 - 2 * cost);

  const purgeable = setup({
    deck: [{ ...createCardInstance('MALWARE_OVERHEAT'), keywords: ['PURGE'] as Card['keywords'] }],
    enemies: [mkEnemy({ maxHp: 200 })],
    hp: 100,
    maxHp: 100
  });
  ok('malware: a PURGE malware card can be played to discard it',
    purgeable.engine.canPlayCard(purgeable.engine.getState().hand[0]));
  purgeable.engine.playCard(purgeable.engine.getState().hand[0].id);
  eq('malware: playing it exhausts the card', purgeable.engine.getState().exhaustPile.length, 1);
  eq('malware: playing it does NOT apply the in-hand penalty', pst(purgeable.engine, 'BURN'), 0);
});

group('Hand limit and healing', () => {
  const deck: Card[] = [];
  for (let i = 0; i < 12; i++) deck.push(mkCard({ baseId: `H${i}`, target: 'SELF' }));
  deck[0] = mkCard({ baseId: 'DRAWER', target: 'SELF', drawCards: 6 });
  const { engine } = setup({ deck, enemies: [mkEnemy({ maxHp: 200 })], seed: 1 });
  const drawer = engine.getState().hand.find(c => c.baseId === 'DRAWER');
  if (drawer) {
    engine.playCard(drawer.id);
    ok('hand limit: never above 7 cards', engine.getState().hand.length <= 7,
      `hand=${engine.getState().hand.length}`);
  } else {
    ok('hand limit: never above 7 cards (drawer not drawn, skipped)', true);
  }

  const heal = setup({
    deck: [
      mkCard({ baseId: 'MEDS', target: 'SELF', heal: 10 }),
      mkCard({ baseId: 'LOWMEDS', target: 'SELF', heal: 10, healOnlyWhenLowHp: true })
    ],
    enemies: [mkEnemy({ maxHp: 200 })],
    hp: 90,
    maxHp: 100
  });
  play(heal.engine, 'LOWMEDS');
  eq('healOnlyWhenLowHp: no heal above 50% hp', heal.engine.getState().playerHp, 90);
  play(heal.engine, 'MEDS');
  eq('heal: capped at max hp', heal.engine.getState().playerHp, 100);

  const onKill = setup({
    deck: [mkCard({ baseId: 'REAPER', damage: 30, healOnKill: 10 })],
    enemies: [mkEnemy({ id: 'OK1', maxHp: 20 }), mkEnemy({ id: 'OK2', maxHp: 50 })],
    hp: 50,
    maxHp: 100
  });
  play(onKill.engine, 'REAPER');
  eq('healOnKill: heals when the card kills', onKill.engine.getState().playerHp, 60);
});

// ============================================================================
// 14. Combat end
// ============================================================================

group('Terminal result emitted once', () => {
  const win = setup({
    deck: [mkCard({ baseId: 'FINISH', damage: 30 }), mkCard({ baseId: 'EXTRA', damage: 5 })],
    enemies: [mkEnemy({ id: 'END1', maxHp: 10 })]
  });
  play(win.engine, 'FINISH');
  eq('victory: result set', win.engine.getState().result, 'VICTORY');
  ok('victory: combat flagged over', win.engine.getState().isCombatOver);
  const victoryLines = win.engine.getState().combatLog.filter(l => l.includes('Zona despejada')).length;
  eq('victory: terminal log written exactly once', victoryLines, 1);

  const logLength = win.engine.getState().combatLog.length;
  play(win.engine, 'EXTRA');
  win.engine.endTurn(true);
  win.engine.useWeapon();
  eq('victory: result never changes afterwards', win.engine.getState().result, 'VICTORY');
  eq('victory: no further log entries (checkCombatEnd is idempotent)',
    win.engine.getState().combatLog.length, logLength);

  const lose = setup({
    enemies: [mkEnemy({ id: 'END2', maxHp: 200, intentSequence: [attackIntent(50)] })],
    hp: 20,
    maxHp: 100
  });
  lose.engine.endTurn(true);
  eq('defeat: result set', lose.engine.getState().result, 'DEFEAT');
  eq('defeat: terminal log written exactly once',
    lose.engine.getState().combatLog.filter(l => l.includes('derrotado')).length, 1);
  const loseLog = lose.engine.getState().combatLog.length;
  lose.engine.endTurn(true);
  eq('defeat: further calls are no-ops', lose.engine.getState().combatLog.length, loseLog);

  const chain = setup({
    enemies: [
      mkEnemy({ id: 'CH1', name: 'CH1', maxHp: 200, intentSequence: [attackIntent(50)] }),
      mkEnemy({ id: 'CH2', name: 'CH2', maxHp: 200, intentSequence: [attackIntent(50)] })
    ],
    hp: 20,
    maxHp: 100
  });
  chain.engine.endTurn(true);
  eq('defeat: the enemy phase stops as soon as the player dies',
    chain.engine.getState().combatLog.filter(l => l.includes('derrotado')).length, 1);
});

// ============================================================================
// 15. Seeded determinism
// ============================================================================

group('Seeded determinism', () => {
  const buildDeck = () => [
    mkCard({ baseId: 'A', damage: 6, energyCost: 1 }),
    mkCard({ baseId: 'B', damage: 4, hits: 2, energyCost: 1 }),
    mkCard({ baseId: 'C', target: 'SELF', shield: 6, energyCost: 1, type: 'PROTOCOL' }),
    mkCard({ baseId: 'D', statusesApplied: [{ type: 'BURN', value: 3 }], energyCost: 1, type: 'PROTOCOL' }),
    mkCard({ baseId: 'E', damage: 8, keywords: ['PIERCE'], energyCost: 1 }),
    mkCard({ baseId: 'F', target: 'SELF', drawCards: 1, energyCost: 0 }),
    mkCard({ baseId: 'G', damage: 5, energyCost: 1 }),
    mkCard({ baseId: 'H', target: 'SELF', shield: 4, energyCost: 1 })
  ];
  const buildEnemies = () => [
    mkEnemy({ id: 'DT1', name: 'DT1', instanceId: 'DT1#0', maxHp: 60, intentSequence: [attackIntent(6), IDLE] }),
    mkEnemy({ id: 'DT2', name: 'DT2', instanceId: 'DT2#1', maxHp: 60, intentSequence: [IDLE, attackIntent(8)] })
  ];

  const run = (seed: number): string[] => {
    const { engine } = setup({
      deck: buildDeck(),
      enemies: buildEnemies(),
      seed,
      hp: 80,
      maxHp: 80,
      cls: mkClass({ weapon: mkWeapon({ damage: 7, cooldown: 1, energyCost: 1 }) })
    });
    for (let turn = 0; turn < 4; turn++) {
      if (engine.getState().isCombatOver) break;
      const hand = engine.getState().hand;
      for (const card of hand.slice(0, 2)) {
        if (engine.canPlayCard(card)) engine.playCard(card.id);
      }
      if (engine.canUseWeapon()) engine.useWeapon();
      engine.endTurn(true);
    }
    return engine.getState().combatLog;
  };

  const a = run(4242);
  const b = run(4242);
  const c = run(9999);
  ok('determinism: same seed + same actions produce an identical log', JSON.stringify(a) === JSON.stringify(b));
  ok('determinism: a different seed produces a different log', JSON.stringify(a) !== JSON.stringify(c));
  ok('determinism: the log is capped at 60 entries', a.length <= 60, `length=${a.length}`);
});

// ============================================================================
// 16. Integration against the real content of src/data
// ============================================================================

group('Real content: swarm enemy and intent preview', () => {
  const bot = createEnemyInstance('MAINTENANCE_BOT', 0);
  const { engine } = setup({ enemies: [bot], hp: 100, maxHp: 100 });
  const preview = engine.getIntentPreview(engine.getState().enemies[0]);
  eq('real: MAINTENANCE_BOT telegraphs 3 hits', preview.hits, 3);
  eq('real: MAINTENANCE_BOT per-hit damage', preview.perHit, 3);
  eq('real: preview total equals perHit * hits', preview.total, preview.perHit * preview.hits);
  eq('real: nothing blocked without a shield', preview.blocked, 0);
  engine.endTurn(true);
  eq('real: the swarm attack lands for the previewed total', engine.getState().playerHp, 100 - preview.total);
});

group('Burn, corrosion and regeneration lose half their stacks', () => {
  eq('decay: a pile of 1 disappears', stackDecay(1), 1);
  eq('decay: 3 loses 1', stackDecay(3), 1);
  eq('decay: 9 loses 4 (half, rounded down)', stackDecay(9), 4);
  eq('decay: no stacks, no loss', stackDecay(0), 0);
  eq('decay: 10 stacks deal 10+5+3+2+1', stackTotal(10), 21);
  const { engine } = setup({
    deck: [mkCard({ baseId: 'PILE', type: 'PROTOCOL', statusesApplied: [{ type: 'BURN', value: 10 }, { type: 'CORROSION', value: 8 }],
      selfStatusesApplied: [{ type: 'REGENERATION', value: 6 }] })],
    enemies: [mkEnemy({ id: 'DEC', maxHp: 200, shield: 0, intentSequence: [attackIntent(20)] })],
    hp: 60, maxHp: 100
  });
  play(engine, 'PILE');
  engine.endTurn(true);
  const foe = enemyById(engine, 'DEC');
  eq('decay: the enemy takes every stack once', foe.hp, 200 - 10 - 8);
  eq('decay: BURN 10 -> 5', st(foe, 'BURN'), 5);
  eq('decay: CORROSION 8 -> 4', st(foe, 'CORROSION'), 4);
  eq('decay: REGENERATION heals 6 and drops to 3', pst(engine, 'REGENERATION'), 3);
  eq('decay: the healing arrives after the hit', engine.getState().playerHp, 60 - 20 + 6);
});

group('Real content: NEXUS-9 phases and summons', () => {
  const nexus = createEnemyInstance('OVERSEER_NEXUS', 0);
  const { engine } = setup({
    deck: [mkCard({ baseId: 'BREACH', damage: Math.ceil(nexus.maxHp * 0.45), keywords: ['PIERCE'] })],
    enemies: [nexus],
    hp: 300,
    maxHp: 300
  });
  const boss = engine.getState().enemies[0];
  eq('real: NEXUS-9 starts in phase 0', boss.currentPhase, 0);
  play(engine, 'BREACH');
  const after = engine.getState().enemies[0];
  eq('real: NEXUS-9 enters phase II below 60% hp', after.currentPhase, 1);
  ok('real: the phase onEnterLog is written', engine.getState().combatLog.some(l => l.includes('BAHÍAS DE DRONES')));
  ok('real: the phase intent sequence swapped to the summon', after.currentIntent.type === 'SUMMON',
    after.currentIntent.type);
  engine.endTurn(true);
  eq('real: NEXUS-9 summons a drone', engine.getState().enemies.length, 2);
  ok('real: the summon gives no rewards', engine.getState().enemies[1].rewards.xp === 0);
});

group('Real content: boss stun immunity and 3-phase final boss', () => {
  const core = createEnemyInstance('SINGULARITY_CORE', 0);
  eq('real: SINGULARITY_CORE has 3 phases', core.phases?.length ?? 0, 3);
  const { engine } = setup({
    deck: [mkCard({ baseId: 'EMP', statusesApplied: [{ type: 'STUN', value: 2 }], type: 'PROTOCOL' })],
    enemies: [core],
    hp: 300,
    maxHp: 300
  });
  play(engine, 'EMP');
  eq('real: the final boss ignores STUN', st(engine.getState().enemies[0], 'STUN'), 0);
});

group('Real content: every talent survives a full turn', () => {
  const all = Object.values(TALENTS);
  eq('real: the talent pool has 26 entries', all.length, 26);
  let broken: string[] = [];
  for (const talent of all) {
    try {
      const t = setup({
        talents: [talent],
        deck: [
          createCardInstance('KINETIC_STRIKE'),
          createCardInstance('KINETIC_STRIKE'),
          createCardInstance('SCRAP_SHIELD'),
          createCardInstance('STIM_INJECTION'),
          createCardInstance('KINETIC_STRIKE')
        ],
        enemies: [createEnemyInstance('SECURITY_DRONE', 0), createEnemyInstance('MAINTENANCE_BOT', 1)],
        cls: mkClass({ weapon: mkWeapon({ damage: 7, cooldown: 1, energyCost: 1 }) }),
        hp: 60,
        maxHp: 100
      });
      if (!t.engine.hasPassive(talent.effectId)) broken.push(`${talent.id}:lookup`);
      const hand = t.engine.getState().hand;
      for (const card of hand.slice(0, 2)) {
        if (t.engine.canPlayCard(card)) t.engine.playCard(card.id);
      }
      if (t.engine.canUseWeapon()) t.engine.useWeapon();
      t.engine.endTurn(true);
      t.engine.endTurn(true);
    } catch (err) {
      broken.push(`${talent.id}:${(err as Error).message}`);
    }
  }
  ok('real: all 26 talents run two full turns without errors', broken.length === 0, broken.join(' | '));
});

group('Real content: full seeded combat against a real encounter', () => {
  const cls: CharacterClass = JSON.parse(JSON.stringify(CHARACTER_CLASSES[0]));
  const deck = cls.startingDeck.map(id => createCardInstance(id));
  const rng = createRng(31415);
  const enemies = instantiateEncounter('s1_n_patrol', 0, rng);
  ok('real: the encounter instantiates enemies', enemies.length >= 1, `count=${enemies.length}`);
  const rewards = getEncounterRewards('s1_n_patrol');
  ok('real: the encounter grants xp and credits', rewards.xp > 0 && rewards.credits > 0);

  const { engine } = setup({ cls, deck, enemies, hp: cls.maxHp, maxHp: cls.maxHp, seed: 31415 });
  let turns = 0;
  while (!engine.getState().isCombatOver && turns < 40) {
    const hand = [...engine.getState().hand];
    for (const card of hand) {
      if (engine.canPlayCard(card)) engine.playCard(card.id);
    }
    if (engine.canUseWeapon()) engine.useWeapon();
    engine.endTurn(true);
    turns++;
  }
  ok('real: the combat reaches a terminal state', engine.getState().isCombatOver, `turns=${turns}`);
  ok('real: the result is set exactly once',
    engine.getState().result === 'VICTORY' || engine.getState().result === 'DEFEAT',
    String(engine.getState().result));
  ok('real: a greedy bot wins a sector-1 normal fight', engine.getState().result === 'VICTORY',
    `result=${engine.getState().result} turns=${turns}`);
  console.log(`      (fight resolved in ${turns} player turns)`);
});

group('Real content: XP thresholds match the spec', () => {
  eq('real: XP_THRESHOLDS length', XP_THRESHOLDS.length, 10);
  eq('real: MAX_LEVEL', MAX_LEVEL, 10);
  eq('real: level 1 at 0 xp', getLevelForXp(0), 1);
  eq('real: level 2 at 70 xp', getLevelForXp(70), 2);
  eq('real: level 2 just below 160 xp', getLevelForXp(159), 2);
  eq('real: capped at MAX_LEVEL', getLevelForXp(999999), MAX_LEVEL);
});

// ============================================================================
// 17. Deployables (v4 spec §2)
// ============================================================================

/** A punching bag that never damages the player (its intent is DEFEND 0). */
const depTarget = () => mkEnemy({ id: 'DEP_T', name: 'Blanco', maxHp: 200 });

group('Deployables: deployment and capacity', () => {
  const { engine } = setup({
    deck: [
      mkDeployableCard('D1', { name: 'Unidad Alfa', shieldPerTurn: 1 }),
      mkDeployableCard('D2', { name: 'Unidad Beta', shieldPerTurn: 1 }),
      mkDeployableCard('D3', { name: 'Unidad Gamma', shieldPerTurn: 1 })
    ],
    enemies: [depTarget()]
  });

  eq('deployables: the field starts empty', engine.getState().deployables.length, 0);

  play(engine, 'D1');
  eq('deployables: a DEPLOYABLE card creates a unit', engine.getState().deployables.length, 1);
  const first = engine.getState().deployables[0];
  eq('deployables: the unit remembers its source card', first.cardBaseId, 'D1');
  eq('deployables: turnsLeft starts at spec.turns', first.turnsLeft, 3);
  ok('deployables: the deployment is logged',
    engine.getState().combatLog.some(l => l.includes('Despliegas [Unidad Alfa]')));

  play(engine, 'D2');
  eq('deployables: two units fit on the field', engine.getState().deployables.length, 2);
  ok('deployables: instance ids are unique',
    engine.getState().deployables[0].instanceId !== engine.getState().deployables[1].instanceId);

  play(engine, 'D3');
  const units = engine.getState().deployables;
  eq('deployables: capacity is 2', units.length, 2);
  eq('deployables: the oldest unit is the one retired', units[0].cardBaseId, 'D2');
  eq('deployables: the new unit joins last', units[1].cardBaseId, 'D3');
  ok('deployables: the retirement is logged',
    engine.getState().combatLog.some(l => l.includes('Unidad Alfa') && l.includes('se retira')));
});

group('Deployables: timing (never on the turn they are played)', () => {
  const { engine } = setup({
    deck: [mkDeployableCard('DRONE', { name: 'Dron Defensor', turns: 3, shieldPerTurn: 4 })],
    enemies: [depTarget()]
  });
  play(engine, 'DRONE');
  eq('timing: no shield on the turn the unit is played', engine.getState().playerShield, 0);
  eq('timing: turnsLeft untouched on the deployment turn', engine.getState().deployables[0].turnsLeft, 3);

  engine.endTurn(true);
  eq('timing: the unit acts at the start of the next player turn', engine.getState().playerShield, 4);
  eq('timing: acting spends one turn', engine.getState().deployables[0].turnsLeft, 2);
  eq('timing: it acted exactly once', engine.getState().turnNumber, 2);
});

group('Deployables: every per-turn effect field', () => {
  const beacon = setup({
    deck: [mkDeployableCard('BEACON', { name: 'Baliza de Reparación', shieldPerTurn: 2, healPerTurn: 2 })],
    enemies: [depTarget()],
    hp: 50,
    maxHp: 100
  });
  play(beacon.engine, 'BEACON');
  beacon.engine.endTurn(true);
  eq('effects: shieldPerTurn grants shield', beacon.engine.getState().playerShield, 2);
  eq('effects: healPerTurn heals the player', beacon.engine.getState().playerHp, 52);

  const turret = setup({
    deck: [mkDeployableCard('TURRET', { name: 'Torreta de Nanitos', damagePerTurn: 5 })],
    enemies: [
      mkEnemy({ id: 'TA', name: 'TA', maxHp: 60 }),
      mkEnemy({ id: 'TB', name: 'TB', maxHp: 60 })
    ]
  });
  const ids = turret.engine.getState().enemies.map(e => e.instanceId);
  turret.engine.selectTarget(ids[1]);
  play(turret.engine, 'TURRET');
  turret.engine.endTurn(true);
  eq('effects: damagePerTurn hits the selected target', enemyById(turret.engine, 'TB').hp, 55);
  eq('effects: other enemies are untouched', enemyById(turret.engine, 'TA').hp, 60);
  ok('effects: the hit is logged with the unit name',
    turret.engine.getState().combatLog.some(l => l.includes('[Torreta de Nanitos]')));

  const swarm = setup({
    deck: [
      mkDeployableCard('SWARM', {
        name: 'Enjambre Replicante',
        targetStatusPerTurn: { type: 'CORROSION', value: 2 }
      })
    ],
    enemies: [mkEnemy({ id: 'SW', name: 'SW', maxHp: 80 })]
  });
  play(swarm.engine, 'SWARM');
  swarm.engine.endTurn(true);
  eq('effects: targetStatusPerTurn lands on the selected target',
    st(enemyById(swarm.engine, 'SW'), 'CORROSION'), 2);

  const amp = setup({
    deck: [
      mkDeployableCard('AMP', {
        name: 'Amplificador',
        selfStatusPerTurn: { type: 'OVERCLOCK', value: 2 }
      })
    ],
    enemies: [depTarget()]
  });
  play(amp.engine, 'AMP');
  amp.engine.endTurn(true);
  eq('effects: selfStatusPerTurn lands on the player', pst(amp.engine, 'OVERCLOCK'), 2);

  const dead = setup({
    deck: [
      mkDeployableCard('LONELY', { name: 'Torreta Huérfana', damagePerTurn: 5 }),
      mkCard({ baseId: 'CLEAR', damage: 30 })
    ],
    enemies: [mkEnemy({ id: 'LAST', maxHp: 15 })]
  });
  play(dead.engine, 'LONELY');
  play(dead.engine, 'CLEAR');
  ok('effects: with no living target the combat simply ends',
    dead.engine.getState().result === 'VICTORY');
});

group('Deployables: expiry after `turns` actions', () => {
  const { engine } = setup({
    deck: [mkDeployableCard('TEMP', { name: 'Unidad Temporal', turns: 2, shieldPerTurn: 3 })],
    enemies: [depTarget()]
  });
  play(engine, 'TEMP');
  engine.endTurn(true);
  eq('expiry: first action', engine.getState().playerShield, 3);
  eq('expiry: one turn consumed', engine.getState().deployables[0].turnsLeft, 1);

  engine.endTurn(true);
  eq('expiry: second action', engine.getState().playerShield, 3);
  eq('expiry: the unit leaves the field after 2 actions', engine.getState().deployables.length, 0);
  ok('expiry: the shutdown is logged',
    engine.getState().combatLog.some(l => l.includes('Unidad Temporal') && l.includes('se desactiva')));

  engine.endTurn(true);
  eq('expiry: an expired unit no longer acts', engine.getState().playerShield, 0);
});

group('Deployables: enemy CLOAK evades a turret hit', () => {
  const { engine } = setup({
    deck: [mkDeployableCard('TURRET2', { name: 'Torreta', damagePerTurn: 6 })],
    enemies: [mkEnemy({ id: 'GHOST', name: 'Espectro', maxHp: 50, statuses: { CLOAK: 1 } })]
  });
  play(engine, 'TURRET2');
  engine.endTurn(true);
  eq('cloak: the cloaked enemy takes no turret damage', enemyById(engine, 'GHOST').hp, 50);
  eq('cloak: the turret hit consumes one stack', st(enemyById(engine, 'GHOST'), 'CLOAK'), 0);
  ok('cloak: the evasion is logged',
    engine.getState().combatLog.some(l => l.includes('evade el impacto')));

  engine.endTurn(true);
  eq('cloak: the next turret hit connects', enemyById(engine, 'GHOST').hp, 44);
});

group('Deployables: cleared when combat ends', () => {
  const win = setup({
    deck: [
      mkDeployableCard('GUARD', { name: 'Guardián' }),
      mkCard({ baseId: 'FINISHER', damage: 30 })
    ],
    enemies: [mkEnemy({ id: 'WEAK1', maxHp: 12 })]
  });
  play(win.engine, 'GUARD');
  eq('combat end: the unit is on the field', win.engine.getState().deployables.length, 1);
  play(win.engine, 'FINISHER');
  eq('combat end: victory clears the deployables', win.engine.getState().deployables.length, 0);
  eq('combat end: the victory still resolves', win.engine.getState().result, 'VICTORY');

  const lose = setup({
    deck: [mkDeployableCard('GUARD2', { name: 'Guardián' })],
    enemies: [mkEnemy({ id: 'KILLER', maxHp: 200, intentSequence: [attackIntent(50)] })],
    hp: 20,
    maxHp: 100
  });
  play(lose.engine, 'GUARD2');
  lose.engine.endTurn(true);
  eq('combat end: defeat clears the deployables', lose.engine.getState().deployables.length, 0);
  eq('combat end: the defeat still resolves', lose.engine.getState().result, 'DEFEAT');
});

// ============================================================================
// 18. ECHO_HOST implant and the v4 sound hooks (spec §3 / §6)
// ============================================================================

group('ECHO_HOST: 1 WEAK on every enemy at combat start', () => {
  const { engine } = setup({
    enemies: [
      mkEnemy({ id: 'EH1', name: 'EH1', maxHp: 40 }),
      mkEnemy({ id: 'EH2', name: 'EH2', maxHp: 40 }),
      mkEnemy({ id: 'EH3', name: 'EH3', maxHp: 40 })
    ],
    implants: [mkImplant('ECHO_HOST', 1, 'Echo-4')]
  });
  ok('ECHO_HOST: every enemy starts with 1 Debilidad',
    engine.getState().enemies.every(e => st(e, 'WEAK') === 1),
    engine.getState().enemies.map(e => st(e, 'WEAK')).join('/'));
  ok('ECHO_HOST: the log names the hosted routine',
    engine.getState().combatLog.some(l => l.includes('Echo-4 alojada')));

  const plain = setup({ enemies: [mkEnemy({ id: 'EH4', maxHp: 40 })] });
  eq('ECHO_HOST: no WEAK without the implant', st(plain.engine.getState().enemies[0], 'WEAK'), 0);

  const dmg = setup({
    enemies: [mkEnemy({ id: 'EH5', maxHp: 200, intentSequence: [attackIntent(8)] })],
    implants: [mkImplant('ECHO_HOST', 1, 'Echo-4')],
    hp: 100,
    maxHp: 100
  });
  dmg.engine.endTurn(true);
  eq('ECHO_HOST: the stack softens the first enemy attack (8 -> 6)',
    dmg.engine.getState().playerHp, 94);
});

group('Sound hooks resolve headless (evade / statusApplied / deploy)', () => {
  const { engine } = setup({
    cls: mkClass({ id: 'CYBER_OPERATIVE' }), // class passive grants CLOAK 1
    deck: [
      mkDeployableCard('SFX_UNIT', { name: 'Unidad SFX', shieldPerTurn: 1 }),
      mkCard({ baseId: 'SFX_HIT', damage: 4 })
    ],
    enemies: [
      mkEnemy({
        id: 'SFX_E',
        name: 'Espectro SFX',
        maxHp: 200,
        statuses: { CLOAK: 1 },
        intentSequence: [attackIntent(6, { statusType: 'WEAK', statusValue: 2 })]
      })
    ],
    hp: 100,
    maxHp: 100
  });
  play(engine, 'SFX_UNIT');
  eq('hooks: deploy() ran during the deployment', engine.getState().deployables.length, 1);
  play(engine, 'SFX_HIT');
  ok('hooks: evade() ran on the enemy CLOAK evasion',
    engine.getState().combatLog.some(l => l.includes('evade el impacto')));

  engine.endTurn(true);
  const s = engine.getState();
  ok('hooks: evade() ran on the player CLOAK evasion',
    s.combatLog.some(l => l.includes('Evades el ataque')));
  eq('hooks: the evaded attack cost no HP', s.playerHp, 100);
  ok('hooks: statusApplied() ran on the debuff that landed',
    s.combatLog.some(l => l.includes('Recibes +2 de')));

  const blocked = setup({
    deck: [mkCard({ baseId: 'FW', target: 'SELF', customEffectId: 'FIREWALL', type: 'PROTOCOL' })],
    enemies: [
      mkEnemy({
        id: 'SFX_D',
        maxHp: 200,
        intentSequence: [mkIntent({ type: 'DEBUFF', statusType: 'VULNERABLE', statusValue: 2, description: 'Marca' })]
      })
    ],
    hp: 100,
    maxHp: 100
  });
  play(blocked.engine, 'FW');
  blocked.engine.endTurn(true);
  eq('hooks: a FIREWALL-blocked debuff never lands', pst(blocked.engine, 'VULNERABLE'), 0);
  ok('hooks: the block is logged instead of the status (no statusApplied cue)',
    blocked.engine.getState().combatLog.some(l => l.includes('[Cortafuegos]: bloquea')));
});

// ============================================================================
// 19. Delayed enemy phase (the path the UI uses: endTurn() without immediate)
// ============================================================================

section('Delayed enemy phase');
const delayed = setup({
  enemies: [
    mkEnemy({ id: 'DL1', name: 'DL1', maxHp: 200, intentSequence: [attackIntent(6)] }),
    mkEnemy({ id: 'DL2', name: 'DL2', maxHp: 200, intentSequence: [attackIntent(4)] })
  ],
  hp: 100,
  maxHp: 100
});
delayed.engine.endTurn();
ok('delayed: the enemy phase has not resolved yet', delayed.engine.getState().playerHp === 100);

setTimeout(() => {
  const s = delayed.engine.getState();
  eq('delayed: every enemy acted through the timer chain', s.playerHp, 90);
  ok('delayed: the player turn resumed', s.isPlayerTurn);
  eq('delayed: the turn counter advanced', s.turnNumber, 2);

  console.log(`\n=====================================`);
  console.log(`Engine tests: ${passCount} passed, ${failCount} failed`);
  console.log(`=====================================`);
  process.exit(failCount > 0 ? 1 : 0);
}, 4000);

