// Builders for enemy intents. The description is generated from the intent data, so the pill the
// player reads can never disagree with what the engine resolves.
import { EnemyIntent, StatusEffectType } from '../types/game';
import { STATUS_LABEL } from './cards';

const C_ATTACK = '#ef4444';
const C_SHIELD = '#00f0ff';
const C_BUFF = '#ff0055';
const C_HEAL = '#34d399';
const C_DEBUFF = '#a855f7';
const C_SUMMON = '#8b5cf6';

interface AttackOpts {
  hits?: number;
  pierce?: boolean;
  statusType?: StatusEffectType;
  statusValue?: number;
  icon?: string;
}

function statusTail(statusType?: StatusEffectType, statusValue?: number): string {
  if (!statusType || !statusValue) return '';
  return ` + ${statusValue} ${STATUS_LABEL[statusType]}`;
}

export function attack(label: string, value: number, opts: AttackOpts = {}): EnemyIntent {
  const hits = opts.hits ?? 1;
  const dmg = hits > 1 ? `${value}×${hits} daño` : `${value} daño`;
  const pierce = opts.pierce ? ' perforante' : '';
  return {
    type: 'ATTACK',
    value,
    hits: hits > 1 ? hits : undefined,
    pierce: opts.pierce,
    statusType: opts.statusType,
    statusValue: opts.statusValue,
    description: `${label} (${dmg}${pierce}${statusTail(opts.statusType, opts.statusValue)})`,
    icon: opts.icon ?? (hits > 1 ? 'Swords' : 'Crosshair'),
    color: C_ATTACK
  };
}

export function defend(label: string, value: number, buffAllies = false): EnemyIntent {
  return {
    type: 'DEFEND',
    value,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${value} Escudo${buffAllies ? ' a todos los aliados' : ''})`,
    icon: 'Shield',
    color: C_SHIELD
  };
}

export function buff(
  label: string,
  statusType: StatusEffectType,
  statusValue: number,
  buffAllies = false,
  icon = 'TrendingUp'
): EnemyIntent {
  return {
    type: 'BUFF',
    statusType,
    statusValue,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${statusValue} ${STATUS_LABEL[statusType]}${buffAllies ? ' a todos los aliados' : ''})`,
    icon,
    color: C_BUFF
  };
}

export function charge(label: string, statusValue: number, buffAllies = false): EnemyIntent {
  return {
    type: 'CHARGE',
    statusType: 'OVERCLOCK',
    statusValue,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${statusValue} ${STATUS_LABEL.OVERCLOCK}${buffAllies ? ' a todos los aliados' : ''})`,
    icon: 'Flame',
    color: C_BUFF
  };
}

export function healIntent(label: string, value: number, buffAllies = false): EnemyIntent {
  return {
    type: 'HEAL',
    value,
    buffAllies: buffAllies || undefined,
    description: `${label} (+${value} HP${buffAllies ? ' a todos los aliados' : ''})`,
    icon: 'HeartPulse',
    color: C_HEAL
  };
}

export function debuff(label: string, statusType: StatusEffectType, statusValue: number): EnemyIntent {
  return {
    type: 'DEBUFF',
    statusType,
    statusValue,
    description: `${label} (${statusValue} ${STATUS_LABEL[statusType]} a ti)`,
    icon: 'Bug',
    color: C_DEBUFF
  };
}

export function summon(label: string, summonId: string): EnemyIntent {
  return {
    type: 'SUMMON',
    summonId,
    description: `${label} (invoca refuerzos)`,
    icon: 'UserPlus',
    color: C_SUMMON
  };
}

export function malware(label: string, copies: number, summonId = 'MALWARE_GLITCH'): EnemyIntent {
  return {
    type: 'MALWARE',
    value: copies,
    statusValue: copies,
    summonId,
    description: `${label} (${copies} carta de Malware a tu descarte)`,
    icon: 'Bug',
    color: C_DEBUFF
  };
}

/** An attack that copies you: every card you play this turn makes it hit harder. */
export function mirror(label: string, value: number, perCard: number, opts: AttackOpts = {}): EnemyIntent {
  const base = attack(label, value, opts);
  return {
    ...base,
    perCard,
    description: `${base.description.slice(0, -1)}, +${perCard} por cada carta que juegues este turno)`,
    icon: opts.icon ?? 'Copy'
  };
}
