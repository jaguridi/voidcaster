// Headless heuristic. Uses the same prerequisite analysis as the player-facing offers.
import { analyzeResonance, cardTags, RESONANCES, type ResonanceLoadout } from '../src/data/resonances';
import type { Card, Weapon } from '../src/types/game';
import { CombatEngine } from '../src/engine/CombatEngine';

export function buildCardBonus(card: Card, loadout: ResonanceLoadout): number {
  if (card.type === 'MALWARE') return 0;
  const tags = cardTags(card);
  let bonus = 0;
  for (const resonance of RESONANCES.filter(r => loadout.implants?.some(i => i.id === r.id))) {
    for (const fit of analyzeResonance(resonance, loadout).rules) {
      if (fit.rule.tag && tags.includes(fit.rule.tag)) bonus += fit.triggers < fit.requiredTriggers ? 8 : 3 / Math.max(1, fit.triggers / 2);
      if (fit.rule.targetStatus && tags.some(t => t === fit.rule.targetStatus)) bonus += !fit.cardSources && !fit.weaponSource ? 9 : 2;
    }
  }
  return bonus;
}

export function buildWeaponBonus(weapon: Weapon, loadout: ResonanceLoadout): number {
  return RESONANCES.filter(r => loadout.implants?.some(i => i.id === r.id))
    .flatMap(r => analyzeResonance(r, loadout).rules)
    .reduce((sum, f) => sum + (f.rule.targetStatus === weapon.statusType && (weapon.statusValue ?? 0) > 0 ? (!f.cardSources ? 8 : 3) : 0), 0);
}

/** Prefer an available resonance or its affordable setup; lethal/survival decisions remain primary. */
export function buildAction(engine: CombatEngine): { kind: 'CARD'; cardId: string; targetId?: string } | null {
  const s = engine.getState();
  if (s.playerHp < s.playerMaxHp * .35) return null;
  if (engine.getIntentPreviews().reduce((n, p) => n + p.hpLoss, 0) >= s.playerHp) return null;
  const legal = s.hand.filter(c => c.type !== 'MALWARE' && engine.canPlayCard(c) && (c.heal ?? 0) > -s.playerHp);
  const candidates: { card: Card; targetId: string; score: number }[] = [];
  for (const implant of s.implants) for (const [index, rule] of (implant.resonanceRules ?? []).entries()) {
    if (rule.event !== 'CARD_PLAY' || (s.resonanceCounts?.[`${implant.id}:${index}`] ?? 0) >= rule.limitPerTurn) continue;
    const triggers = legal.filter(c => !rule.tag || cardTags(c).includes(rule.tag));
    for (const enemy of s.enemies) {
      for (const card of triggers) {
        if (rule.targetStatus && !enemy.statuses[rule.targetStatus]) continue;
        if (rule.attackNumber && s.attacksPlayedThisTurn + 1 !== rule.attackNumber) continue;
        if (card.deployable && s.deployables.length >= 2) continue;
        const preview = engine.previewCard(card.id, enemy.instanceId);
        if (preview.result === 'DEFEAT' || !preview.resonanceActivations.includes(`${implant.id}:${index}`)) continue;
        candidates.push({ card, targetId: enemy.instanceId, score: 10 + preview.targets.reduce((n, t) => n + t.hpLoss, 0) + Math.max(0, preview.hpDelta) });
      }
      if (rule.targetStatus && !enemy.statuses[rule.targetStatus]) for (const source of legal) {
        if (!cardTags(source).some(t => t === rule.targetStatus)) continue;
        if (!triggers.some(c => c.id !== source.id && engine.getCardEffectiveCost(c) + engine.getCardEffectiveCost(source) <= s.energy)) continue;
        candidates.push({ card: source, targetId: enemy.instanceId, score: 6 });
      }
    }
  }
  const chosen = candidates.sort((a, b) => b.score - a.score)[0];
  return chosen ? { kind: 'CARD', cardId: chosen.card.id, targetId: chosen.targetId } : null;
}
