// "Expert" bot: plans each turn by playing it out on copies of the real engine, enemy phase included.
// It never peeks: every copy reshuffles the draw pile and uses its own RNG, so unknown draws stay unknown.
import { CombatEngine, type CombatState } from '../src/engine/CombatEngine';
import { SYMBIOSIS_CORROSION, SYMBIOSIS_HEAL, SYMBIOSIS_PRESSURE } from '../src/engine/dynamics';
import { createRng, type Rng } from '../src/engine/rng';
import { stackTotal } from '../src/engine/statusDecay';
import type { Card, Enemy } from '../src/types/game';

export type PlannedAction = { kind: 'CARD'; cardId: string; targetId?: string } | { kind: 'WEAPON'; targetId?: string };

const quiet = new Proxy({}, { get: () => () => undefined });

/** Shallow where the engine only replaces, deep where it mutates (checked by `assertIsolated`). */
function copyState(s: CombatState): CombatState {
  const enemy = (e: Enemy): Enemy => ({ ...e, statuses: { ...e.statuses } });
  return {
    ...s, resonanceCounts: { ...s.resonanceCounts },
    resonanceStats: s.resonanceStats && Object.fromEntries(Object.entries(s.resonanceStats).map(([k, v]) => [k, { ...v }])),
    playerStatuses: { ...s.playerStatuses }, hand: [...s.hand], drawPile: [...s.drawPile], discardPile: [...s.discardPile], exhaustPile: [...s.exhaustPile],
    enemies: s.enemies.map(enemy), defeatedEnemies: s.defeatedEnemies.map(enemy), weapon: { ...s.weapon },
    deployables: s.deployables.map(d => ({ ...d })), echoes: s.echoes && [...s.echoes],
    alarmMarks: s.alarmMarks && { ...s.alarmMarks, enemies: { ...s.alarmMarks.enemies } }, combatLog: []
  };
}

export function forkEngine(engine: CombatEngine, rng: Rng, reshuffle: boolean): CombatEngine {
  const src = engine as unknown as Record<string, unknown>;
  const copy = Object.assign(Object.create(CombatEngine.prototype), src) as Record<string, unknown>;
  const state = copyState(engine.getState());
  if (reshuffle) state.drawPile = rng.shuffle(state.drawPile);
  copy.state = state;
  copy.rng = createRng(rng.int(1, 0x7fffffff));
  copy.sound = quiet; copy.fx = quiet;
  copy.onStateChange = () => undefined;
  copy.enemyLabelCounts = { ...(src.enemyLabelCounts as object) };
  copy.pendingPhase = null; copy.timer = null;
  return copy as unknown as CombatEngine;
}

const tri = (n = 0) => stackTotal(n);

/** How good is this position at the start of my next turn? In points of player HP. */
export function evaluate(s: CombatState): number {
  if (s.result === 'DEFEAT' || s.playerHp <= 0) return -10000 - s.enemies.reduce((n, e) => n + e.hp, 0);
  const hp = s.playerHp + Math.min(s.playerHp, s.playerMaxHp * 0.4) * 0.6;
  if (s.result === 'VICTORY') return 5000 + hp * 4;
  let v = hp;
  for (const e of s.enemies) {
    const st = e.statuses;
    const dot = tri(st.BURN) + Math.max(0, tri(st.CORROSION) - e.shield) * 0.8;
    const left = Math.max(e.hp * 0.12, e.hp - dot * 0.8);
    // Remaining work costs health at roughly the rate this enemy hits; being alive costs on its own.
    const hit = Math.max(...e.intentSequence.map(i => (i.type === 'ATTACK' ? (i.value ?? 0) * Math.max(1, i.hits ?? 1) : 0)), 0);
    v -= left * 0.42 + hit * 0.35 + e.shield * 0.2 + (st.OVERCLOCK ?? 0) * 0.7 + (st.CLOAK ?? 0) * 3 + (st.THORNS ?? 0);
    v += Math.min(4, st.VULNERABLE ?? 0) * 1.6 + Math.min(4, st.WEAK ?? 0) * 1.6 + Math.min(4, st.SHOCK ?? 0) * 1.8 + (st.STUN ?? 0) * hit * 0.6 + (st.PRESSURE ?? 0) * 0.6;
  }
  const p = s.playerStatuses;
  v += Math.min(3, p.CLOAK ?? 0) * 6 + (p.FOCUS ?? 0) * 4 + tri(p.REGENERATION) * 0.8 + (p.OVERCLOCK ?? 0) * 0.5 + (p.THORNS ?? 0) * 1.5;
  v -= tri(p.BURN) * 0.9 + tri(p.CORROSION) * 0.7 + (p.WEAK ?? 0) * 2.5 + (p.VULNERABLE ?? 0) * 3 + (p.SHOCK ?? 0) * 2.5 + (p.STUN ?? 0) * 12 + (p.PRESSURE ?? 0) * 1.1;
  v += s.playerShield * 0.6 - s.discardPile.concat(s.drawPile).filter(c => c.type === 'MALWARE').length * 1.5;
  for (const { spec, turnsLeft } of s.deployables) {
    v += turnsLeft * ((spec.damagePerTurn ?? 0) * 0.42 + (spec.shieldPerTurn ?? 0) * 0.6 + (spec.healPerTurn ?? 0) * 0.9 + (spec.targetStatusPerTurn?.value ?? 0) * 0.9 + (s.characterClass.subclass === 'ABYSSAL_BREEDER' ? SYMBIOSIS_PRESSURE * 0.6 + SYMBIOSIS_CORROSION * 0.9 + SYMBIOSIS_HEAL * 0.9 : 0));
  }
  return v;
}

function legalActions(engine: CombatEngine): PlannedAction[] {
  const s = engine.getState();
  const out: PlannedAction[] = [];
  const seen = new Set<string>();
  const targeted = (c: Card) => c.target !== 'ALL_ENEMIES' && (!!c.customEffectId || c.type === 'ATTACK' || !!c.statusesApplied?.length || s.characterClass.id === 'NANO_MANCER' || s.implants.some(i => i.resonanceRules));
  for (const card of s.hand) {
    if (!engine.canPlayCard(card)) continue;
    const key = `${card.baseId}:${card.level ?? 0}:${card.enchantment ?? ''}`;
    if (seen.has(key)) continue; // identical copies are interchangeable
    seen.add(key);
    for (const e of targeted(card) ? s.enemies : s.enemies.slice(0, 1)) out.push({ kind: 'CARD', cardId: card.id, targetId: e.instanceId });
  }
  if (engine.canUseWeapon()) for (const e of s.enemies) out.push({ kind: 'WEAPON', targetId: e.instanceId });
  return out;
}

function perform(engine: CombatEngine, a: PlannedAction): boolean {
  if (a.kind === 'WEAPON') { if (!engine.canUseWeapon()) return false; engine.useWeapon(a.targetId); return true; }
  const s = engine.getState(), card = s.hand.find(c => c.id === a.cardId);
  if (!card || !engine.canPlayCard(card)) return false;
  engine.playCard(a.cardId, a.targetId);
  return true;
}

const signature = (s: CombatState) => [s.energy, s.playerHp, s.playerShield, s.weapon.currentCooldown, s.hand.map(c => c.baseId).sort().join(), JSON.stringify(s.playerStatuses),
  s.enemies.map(e => `${e.hp}/${e.shield}/${JSON.stringify(e.statuses)}`).join(';'), s.deployables.length].join('|');

const BEAM = 4, DEPTH = 8;

/** Best line for this turn; replans whenever a card draws, because only then is there news. */
function planTurn(engine: CombatEngine, rng: Rng): PlannedAction[] {
  const settle = (e: CombatEngine) => {
    if (e.getState().isCombatOver) return evaluate(e.getState());
    const end = forkEngine(e, rng, true);
    end.endTurn(true);
    return evaluate(end.getState());
  };
  const root = forkEngine(engine, rng, true);
  let best = { value: settle(root), line: [] as PlannedAction[] };
  let beam = [{ engine: root, line: [] as PlannedAction[], rank: 0 }];
  for (let d = 0; d < DEPTH && beam.length; d++) {
    const next: typeof beam = [], seen = new Set<string>();
    for (const node of beam) for (const action of legalActions(node.engine)) {
      const e = forkEngine(node.engine, rng, false);
      if (!perform(e, action)) continue;
      const s = e.getState(), key = signature(s);
      if (seen.has(key)) continue;
      seen.add(key);
      const line = [...node.line, action], value = settle(e);
      if (value > best.value + 0.01) best = { value, line };
      if (!s.isCombatOver) next.push({ engine: e, line, rank: value + s.energy * 2.5 + s.hand.length * 0.3 });
    }
    beam = next.sort((a, b) => b.rank - a.rank).slice(0, BEAM);
  }
  return best.line;
}

export function expertTurn(engine: CombatEngine, rng: Rng): void {
  for (let guard = 0; guard < 25; guard++) {
    const s = engine.getState();
    if (s.isCombatOver || !s.isPlayerTurn) return;
    const line = planTurn(engine, rng);
    if (!line.length) return;
    for (const action of line) {
      const handBefore = engine.getState().hand.length;
      if (!perform(engine, action) || engine.getState().isCombatOver) break;
      // A draw reveals new cards: stop following a plan made without them.
      if (engine.getState().hand.length >= handBefore) break;
    }
  }
}

/** Fails loudly if exploring a turn ever leaks into the live fight. */
export function assertIsolated(engine: CombatEngine): void {
  const before = JSON.stringify(engine.getSnapshot());
  planTurn(engine, createRng(7));
  if (JSON.stringify(engine.getSnapshot()) !== before) throw new Error('planner mutated the live combat');
}
