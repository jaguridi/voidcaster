import { stackDecay } from '../../engine/statusDecay';
import React from 'react';
import { StatusEffectType } from '../../types/game';
import { Shield, Flame, Zap, Droplets, EyeOff, Gauge, BatteryCharging, Crosshair, TrendingDown, HeartPulse, Ban, Grip, CircleGauge } from 'lucide-react';
import { IMPLOSION_DAMAGE, PRESSURE_LIMIT } from '../../engine/dynamics';
import { IconComponent } from './LucideIcon';
import { STATUS_LABEL } from '../../data/cards';

export interface StatusVisual {
  Icon: IconComponent;
  /** Short Spanish name (shared with card descriptions via STATUS_LABEL). */
  label: string;
  /** Tooltip text (receives the stack count). */
  describe: (value: number) => string;
  color: string;
}

const make = (type: StatusEffectType, Icon: IconComponent, color: string, describe: (v: number) => string): StatusVisual =>
  ({ Icon, color, label: STATUS_LABEL[type], describe });

export const STATUS_VISUALS: Record<StatusEffectType, StatusVisual> = {
  SHIELD: make('SHIELD', Shield, '#92d8ec', v => `Absorbe ${v} de daño no perforante.`),
  BURN: make('BURN', Flame, '#ffb14f', v => `Pierde ${v} HP por ronda, sin que el escudo lo frene. Después baja ${stackDecay(v)}.`),
  SHOCK: make('SHOCK', Zap, '#7fe2ff', () => 'Recibe daño amplificado en el próximo ataque. Se gasta 1 por ataque.'),
  CORROSION: make('CORROSION', Droplets, '#b4e67a', v => `Recibe ${v} de daño por ronda; el escudo lo absorbe primero. Después baja ${stackDecay(v)}.`),
  CLOAK: make('CLOAK', EyeOff, '#c7b0ff', v => `Esquiva por completo los próximos ${v} impactos.`),
  OVERCLOCK: make('OVERCLOCK', Gauge, '#ff9db0', v => `Su próximo ataque hace +${v} de daño en el primer impacto.`),
  FOCUS: make('FOCUS', BatteryCharging, '#ffe08a', v => `Ganas +${v} de energía al empezar el próximo turno.`),
  VULNERABLE: make('VULNERABLE', Crosshair, '#ff8f7a', () => 'Recibe +25% de daño. Baja 1 por ronda.'),
  WEAK: make('WEAK', TrendingDown, '#e0b48c', () => 'Inflige −25% de daño. Baja 1 por ronda.'),
  REGENERATION: make('REGENERATION', HeartPulse, '#93d9a8', v => `Recupera ${v} HP al empezar el turno. Después baja ${stackDecay(v)}.`),
  STUN: make('STUN', Ban, '#e6e2d8', v => `Pierde ${v === 1 ? 'su próxima acción' : `sus próximas ${v} acciones`}. Los jefes son inmunes.`),
  THORNS: make('THORNS', Grip, '#8fdcc8', v => `Cada impacto recibido devuelve ${v} de daño perforante.`),
  PRESSURE: make('PRESSURE', CircleGauge, '#7fe9dc', v => `No baja sola. Al llegar a ${PRESSURE_LIMIT} se gasta e implosiona: ${IMPLOSION_DAMAGE} de daño que ignora el escudo. Faltan ${Math.max(0, PRESSURE_LIMIT - v)}.`)
};

/** Most tactically relevant statuses first. */
const STATUS_ORDER: StatusEffectType[] = ['PRESSURE', 'STUN', 'CLOAK', 'OVERCLOCK', 'VULNERABLE', 'WEAK', 'SHOCK', 'BURN', 'CORROSION', 'THORNS', 'REGENERATION', 'FOCUS', 'SHIELD'];

export const sortStatuses = (statuses: Partial<Record<StatusEffectType, number>> | undefined): Array<[StatusEffectType, number]> => {
  if (!statuses) return [];
  return (Object.entries(statuses) as Array<[StatusEffectType, number | undefined]>)
    .filter(([type, value]) => (value || 0) > 0 && !!STATUS_VISUALS[type])
    .sort((a, b) => STATUS_ORDER.indexOf(a[0]) - STATUS_ORDER.indexOf(b[0]))
    .map(([type, value]) => [type, value || 0]);
};

export const StatusPill: React.FC<{ type: StatusEffectType; value: number }> = ({ type, value }) => {
  const visual = STATUS_VISUALS[type];
  if (!visual || value <= 0) return null;
  const { Icon } = visual;
  return (
    <span className="st" style={{ '--c': visual.color } as React.CSSProperties} data-tip={`${visual.label} ${value}|${visual.describe(value)}`}>
      <Icon />{value}<span className="sr-only"> {visual.label}</span>
    </span>
  );
};

export const StatusRow: React.FC<{ statuses: Partial<Record<StatusEffectType, number>> | undefined; className?: string }> = ({ statuses, className }) => {
  const entries = sortStatuses(statuses);
  if (!entries.length) return null;
  return <div className={`st-row ${className ?? ''}`}>{entries.map(([type, value]) => <StatusPill key={type} type={type} value={value} />)}</div>;
};
