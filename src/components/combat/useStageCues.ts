import React from 'react';
import { ParticleFX, type StageCue } from '../../fx/ParticleSystem';
import { getPreferences } from '../../engine/preferences';
import type { CombatState } from '../../engine/CombatEngine';
import type { Enemy } from '../../types/game';
import { STATUS_VISUALS } from '../common/statusVisuals';

const q = (root: HTMLElement | null, sel: string) => root?.querySelector<HTMLElement>(sel) ?? null;
const foeEl = (root: HTMLElement | null, id: string) => q(root, `[data-enemy-id="${CSS.escape(id)}"] .foe-fig`);

/** Lunges, recoils, flashes and screen shake, driven by the FX cue channel. */
export function useStageCues(root: React.RefObject<HTMLElement>, onPhase: (name: string) => void) {
  const phaseRef = React.useRef(onPhase);
  phaseRef.current = onPhase;
  React.useEffect(() => ParticleFX.on((cue: StageCue) => {
    const { motion, speed } = getPreferences();
    if (cue.kind === 'enemy-phase') phaseRef.current(cue.name);
    if (!motion) return;
    const el = root.current;
    const hero = q(el, '.hero-fig');
    const go = (node: HTMLElement | null, frames: Keyframe[], ms: number, easing = 'cubic-bezier(.2,.8,.3,1)') =>
      node?.animate(frames, { duration: ms / speed, easing, composite: 'add' });

    if (cue.kind === 'card' || cue.kind === 'weapon') {
      if (cue.damaging) go(hero, [{ transform: 'translateX(0)' }, { transform: 'translateX(-10px) rotate(-1deg)', offset: .22 }, { transform: 'translateX(34px) rotate(1.6deg)', offset: .5 }, { transform: 'translateX(0)' }], 420);
      else go(hero, [{ transform: 'scale(1)' }, { transform: 'scale(1.035) translateY(-6px)' }, { transform: 'scale(1)' }], 420);
    } else if (cue.kind === 'enemy-act') {
      const fig = foeEl(el, cue.instanceId);
      if (cue.intent === 'ATTACK') go(fig, [{ transform: 'translateX(0)' }, { transform: 'translateX(16px)', offset: .25 }, { transform: 'translateX(-58px) scale(1.05)', offset: .5 }, { transform: 'translateX(0)' }], 520);
      else go(fig, [{ transform: 'scale(1)' }, { transform: 'scale(1.06) translateY(-6px)' }, { transform: 'scale(1)' }], 520);
    } else if (cue.kind === 'impact') {
      const own = cue.anchor.kind === 'player';
      const node = cue.anchor.kind === 'player' ? hero : foeEl(el, cue.anchor.instanceId);
      const hurt = cue.type === 'DAMAGE' || cue.type === 'CRIT' || cue.type === 'BURN' || cue.type === 'CORROSION';
      const dir = own ? -1 : 1;
      if (cue.type === 'EVADE') go(node, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${dir * 42}px) skewX(${-dir * 8}deg)`, opacity: .35 }, { transform: 'translateX(0)', opacity: 1 }], 360);
      else if (hurt) {
        const k = Math.min(1, .3 + cue.amount / 26);
        go(node, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 26 * k}px) rotate(${dir * 2.4 * k}deg)`, offset: .2 }, { transform: `translateX(${-dir * 8 * k}px)`, offset: .55 }, { transform: 'translateX(0)' }], 330);
        node?.animate([{ filter: 'brightness(2.6) saturate(.3)' }, { filter: 'brightness(1)' }], { duration: 210 / speed });
        if (own || cue.amount >= 14) {
          const s = Math.min(own ? 13 : 9, 2 + cue.amount * .42);
          go(el, [0, -1, .8, -.5, .25, 0].map(m => ({ transform: `translate(${m * s}px, ${m * s * -.55}px)` })), 300, 'linear');
        }
        if (own) q(el, '.hurt-veil')?.animate([{ opacity: Math.min(.9, .25 + cue.amount / 30) }, { opacity: 0 }], { duration: 520 / speed });
      }
    }
  }), [root]);
}

/**
 * The GPU compiles each filter the first time it is drawn, which froze the first hit of a session
 * for about 0.3 s. Playing the same effects at imperceptible strength on entry moves that cost to
 * the opening fade.
 */
export function useWarmEffects(root: React.RefObject<HTMLElement>) {
  React.useEffect(() => {
    if (!getPreferences().motion) return;
    const nodes = root.current?.querySelectorAll<HTMLElement>('.hero-fig, .foe-fig, .hc .card') ?? [];
    nodes.forEach(node => {
      node.animate(node.matches('.card')
        ? [{ filter: 'brightness(1.004) blur(.4px)' }, { filter: 'brightness(1) blur(0px)' }]
        : [{ filter: 'brightness(1.004) saturate(.996)' }, { filter: 'brightness(1)' }], { duration: 210 });
      node.animate([{ transform: 'rotate(.02deg) scale(1.0005)' }, { transform: 'none' }], { duration: 210, composite: 'add' });
    });
  }, [root]);
}

/** Announces gained statuses as floating text by comparing consecutive states. */
export function useStatusCallouts(state: CombatState | null) {
  const last = React.useRef<Map<string, Partial<Record<string, number>>>>(new Map());
  React.useEffect(() => {
    if (!state) { last.current.clear(); return; }
    const rows: Array<[string, Partial<Record<string, number>>]> = [['player', state.playerStatuses], ...state.enemies.map(e => [e.instanceId, e.statuses] as [string, Partial<Record<string, number>>])];
    const next = new Map<string, Partial<Record<string, number>>>();
    for (const [id, now] of rows) {
      const before = last.current.get(id);
      next.set(id, { ...now });
      if (!before) continue;
      Object.entries(now).filter(([type, v]) => (v ?? 0) > (before[type] ?? 0)).forEach(([type, v], i) => {
        const visual = STATUS_VISUALS[type as keyof typeof STATUS_VISUALS];
        if (visual) ParticleFX.addLabel(`+${(v ?? 0) - (before[type] ?? 0)} ${visual.label}`, visual.color, id === 'player' ? { kind: 'player' } : { kind: 'enemy', instanceId: id }, i);
      });
    }
    last.current = next;
  }, [state]);
}

export interface StageActor { enemy: Enemy; dying: boolean }
const DEATH_MS = 900;

/** Living enemies plus the ones still playing their death animation, in stage order. */
export function useStageActors(state: CombatState | null): StageActor[] {
  const [corpses, setCorpses] = React.useState<Enemy[]>([]);
  const order = React.useRef<string[]>([]);
  const seen = React.useRef<Set<string>>(new Set());
  const enemies = state?.enemies ?? [], fallen = state?.defeatedEnemies ?? [];
  for (const e of enemies) if (!order.current.includes(e.instanceId)) order.current.push(e.instanceId);
  React.useEffect(() => {
    // Only enemies that were on stage in this mount get a death scene (not after a reload).
    const fresh = fallen.filter(e => !seen.current.has(e.instanceId) && order.current.includes(e.instanceId));
    if (!fresh.length) return;
    fresh.forEach(e => seen.current.add(e.instanceId));
    const speed = getPreferences().speed;
    setCorpses(c => [...c, ...fresh]);
    setTimeout(() => fresh.forEach(e => ParticleFX.spawnDeath({ kind: 'enemy', instanceId: e.instanceId }, !!e.isBoss || !!e.isElite)), 240 / speed);
    setTimeout(() => setCorpses(c => c.filter(x => !fresh.includes(x))), (e => (e ? 1500 : DEATH_MS))(fresh.some(f => f.isBoss)) / speed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallen.length]);
  const actors: StageActor[] = [
    ...enemies.map(enemy => ({ enemy, dying: false })),
    // A just-defeated enemy is shown immediately, before the effect above has run.
    ...[...corpses, ...fallen.filter(e => order.current.includes(e.instanceId) && !seen.current.has(e.instanceId) && !corpses.includes(e))].map(enemy => ({ enemy, dying: true }))
  ];
  return actors.sort((a, b) => order.current.indexOf(a.enemy.instanceId) - order.current.indexOf(b.enemy.instanceId));
}
