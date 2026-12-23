// What an event option costs, gives and requires, read from its own data so the
// text on the button can never disagree with what the engine applies.
import type { StoryEvent, StoryEventOption, StoryFlags, StoryOutcome } from '../types/game';
import { CARD_DATABASE } from './cards';
import { IMPLANTS_DATABASE } from './implants';
import { flagConditionHolds } from './story';

export interface OutcomePart {
  tone: 'good' | 'bad' | 'flat';
  text: string;
  /** `data-tip` payload ("Título|Explicación") when there is more to read. */
  tip?: string;
}

const signed = (value: number) => (value > 0 ? `+${value}` : `−${Math.abs(value)}`);

export function describeOutcome(outcome: StoryOutcome): OutcomePart[] {
  const parts: OutcomePart[] = [];
  if (outcome.hpDelta) parts.push({ tone: outcome.hpDelta > 0 ? 'good' : 'bad', text: `${signed(outcome.hpDelta)} HP` });
  if (outcome.creditsDelta) {
    parts.push({ tone: outcome.creditsDelta > 0 ? 'good' : 'bad', text: `${signed(outcome.creditsDelta)} créditos` });
  }
  const card = outcome.gainCardId ? CARD_DATABASE[outcome.gainCardId] : undefined;
  if (card) {
    const malware = card.type === 'MALWARE';
    parts.push({
      tone: malware ? 'bad' : 'good',
      text: malware ? card.name : `Carta: ${card.name}`,
      tip: `${card.name}|${card.description}`
    });
  }
  const implant = outcome.gainImplantId ? IMPLANTS_DATABASE[outcome.gainImplantId] : undefined;
  if (implant) parts.push({ tone: 'good', text: `Implante: ${implant.name}`, tip: `${implant.name}|${implant.description}` });
  if (outcome.removeCardPrompt) {
    parts.push({
      tone: 'good',
      text: 'Elimina una carta',
      tip: 'Elimina una carta|Elimina un malware de tu mazo. Si no tienes ninguno, elimina una de tus cartas de ataque iniciales.'
    });
  }
  if (outcome.weaponDamageDelta) parts.push({ tone: 'good', text: `${signed(outcome.weaponDamageDelta)} de daño de arma` });
  if (Object.keys(outcome.setFlags ?? {}).some(key => !key.endsWith('Seen'))) {
    parts.push({ tone: 'flat', text: 'Tendrá consecuencias' });
  }
  return parts;
}

/** Options that exist for this run: story branches and class options of others are never shown. */
export function visibleOptions(event: StoryEvent, flags: StoryFlags, classId?: string): StoryEventOption[] {
  return event.options.filter(
    o => flagConditionHolds(flags, o.requires) && (o.check?.type !== 'CLASS' || o.check.value === classId)
  );
}

/** Null when the option can be taken, otherwise the reason it cannot. */
export function blockedReason(option: StoryEventOption, run: { hp: number; credits: number; classId?: string }): string | null {
  const check = option.check;
  if (!check) return null;
  if (check.type === 'CREDITS' && run.credits < check.value) return `Necesitas ${check.value} créditos`;
  if (check.type === 'HP_MIN' && run.hp < check.value) return `Necesitas ${check.value} HP`;
  if (check.type === 'CLASS' && run.classId !== check.value) return 'Otra clase';
  return null;
}
