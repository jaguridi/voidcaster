import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import type { Card, ConditionType, DeployableSpec, StatusEffectType } from '../../types/game';
import { GLOSSARY, type GlossaryEntry } from '../../data/glossary';
import { upgradeCard } from '../../data/cards';
import { ENCHANTMENTS } from '../../data/enchantments';
import { CARD_TYPE_LABEL, ENERGY_LABEL, RARITY_LABEL, TARGET_LABEL } from '../../data/labels';
import { STATUS_VISUALS } from '../common/statusVisuals';
import { Sheet } from '../common/Sheet';
import { CardView } from '../combat/CardView';

const CONDITION: Record<ConditionType, string> = {
  TARGET_SHIELDED: 'si el objetivo tiene escudo', TARGET_BURNING: 'si el objetivo está en llamas', TARGET_CORRODED: 'si el objetivo está corroído',
  TARGET_SHOCKED: 'si el objetivo está electrificado', TARGET_LOW_HP: 'si el objetivo está herido', SELF_LOW_HP: 'si tú estás herido',
  TARGET_PRESSURED: 'si el objetivo tiene Presión', FIRST_CARD: 'si es la primera carta del turno'
};
const statusName = (t: StatusEffectType) => STATUS_VISUALS[t]?.label || t;
const list = (s?: Array<{ type: StatusEffectType; value: number }>) => (s ?? []).map(x => `${statusName(x.type)} ${x.value}`).join(', ');
const percent = (n: number) => Math.round(n * 100);

/** What a deployed unit does on each of its turns, in words. */
function unitText(u: DeployableSpec): string {
  const parts = [u.shieldPerTurn && `${u.shieldPerTurn} de escudo`, u.healPerTurn && `${u.healPerTurn} de curación`, u.damagePerTurn && `${u.damagePerTurn} de daño al objetivo`,
    u.targetStatusPerTurn && `${statusName(u.targetStatusPerTurn.type)} ${u.targetStatusPerTurn.value} al objetivo`, u.selfStatusPerTurn && `${statusName(u.selfStatusPerTurn.type)} ${u.selfStatusPerTurn.value} a ti`].filter(Boolean);
  return parts.length ? parts.join(', ') : 'sin efecto por turno';
}

function facts(card: Card): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const hits = Math.max(1, card.hits || 1), cb = card.conditionalBonus, combo = card.comboBonus;
  if (card.damage) out.push(['Daño', hits > 1 ? `${card.damage} por impacto, ${hits} impactos (${card.damage * hits})` : `${card.damage}`]);
  if (card.shield) out.push(['Escudo', `${card.shield}`]);
  if (card.heal) out.push([card.heal > 0 ? 'Curación' : 'Vida que pagas', `${Math.abs(card.heal)}${card.healOnlyWhenLowHp ? ', solo con vida baja' : ''}`]);
  if (card.vent) out.push(['Presión que liberas', `${card.vent}`]);
  if (card.healOnKill) out.push(['Curación al matar', `${card.healOnKill}`]);
  if (card.drawCards) out.push(['Cartas que robas', `${card.drawCards}`]);
  if (card.energyGain) out.push(['Energía que ganas', `${card.energyGain}`]);
  if (card.statusesApplied?.length) out.push(['Efectos en el objetivo', list(card.statusesApplied)]);
  if (card.selfStatusesApplied?.length) out.push(['Efectos en ti', list(card.selfStatusesApplied)]);
  if (combo) out.push(['Combo, si ya jugaste otra carta', [combo.damage && `+${combo.damage} de daño por impacto`, combo.shield && `+${combo.shield} de escudo`, combo.draw && `robas ${combo.draw} más`].filter(Boolean).join(', ')]);
  if (cb) {
    const low = cb.condition === 'TARGET_LOW_HP' || cb.condition === 'SELF_LOW_HP';
    out.push(['Bono', `${[cb.bonusDamage && `+${cb.bonusDamage} de daño`, cb.multiplier && `×${cb.multiplier} de daño`].filter(Boolean).join(' y ')} ${CONDITION[cb.condition]}${low ? ` (por debajo del ${percent(cb.threshold ?? 0.5)}%)` : ''}`]);
  }
  if (card.keywords?.includes('EXECUTE')) out.push(['Ejecutar', `Daño doble si el objetivo tiene menos del ${percent(card.executeThreshold ?? 0.3)}% de vida`]);
  if (card.deployable) out.push([`${card.deployable.name}, ${card.deployable.turns} turnos`, unitText(card.deployable)]);
  if (card.enchantment) { const e = ENCHANTMENTS[card.enchantment]; if (e) out.push([`Encantamiento: ${e.name}`, e.description]); }
  return out;
}

export const CardInspectorModal: React.FC = () => {
  const { inspectedCard: card, closeCardInspector } = useGame();
  if (!card) return null;
  const ids = [...(card.target === 'ALL_ENEMIES' ? ['AREA'] : []), ...(card.keywords ?? []), ...(card.statusesApplied ?? []).map(s => s.type), ...(card.selfStatusesApplied ?? []).map(s => s.type), ...(card.vent || card.customEffectId === 'TRANSFER_PRESSURE' ? ['PRESSURE'] : []), ...(card.customEffectId ? [card.customEffectId] : []), card.energyType];
  const terms = [...new Set(ids)].map(id => GLOSSARY[id]).filter((g): g is GlossaryEntry => !!g);
  const upgradable = (card.level || 0) < 2 && card.type !== 'MALWARE';
  return (
    <Sheet title={card.name} onClose={closeCardInspector} className="inspector">
      <div className="inspect">
        <div className="inspect-cards"><CardView card={card} inspectable={false} />{upgradable && <><ArrowRight aria-label="Mejorada" /><CardView card={upgradeCard({ ...card })} inspectable={false} /></>}</div>
        <div className="inspect-text">
          <p className="soft">{CARD_TYPE_LABEL[card.type]}, afinidad {ENERGY_LABEL[card.energyType].toLowerCase()}, {RARITY_LABEL[card.rarity].toLowerCase()}. Coste {card.energyCost}. Objetivo: {TARGET_LABEL[card.target].toLowerCase()}.</p>
          <dl className="facts">{facts(card).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <dl className="terms">{terms.map(g => <div key={g.id}><dt style={{ color: g.color }}>{g.name}</dt><dd>{g.description}</dd></div>)}</dl>
        </div>
      </div>
    </Sheet>
  );
};
