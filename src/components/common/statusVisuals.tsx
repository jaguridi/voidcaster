import React from 'react';
import { StatusEffectType } from '../../types/game';
import {
  Shield,
  Flame,
  Zap,
  Skull,
  EyeOff,
  Cpu,
  Battery,
  TriangleAlert,
  TrendingDown,
  HeartPulse,
  Ban,
  Grip
} from 'lucide-react';
import { IconComponent } from './LucideIcon';
import { STATUS_LABEL } from '../../data/cards';

export interface StatusVisual {
  Icon: IconComponent;
  /** Short Spanish name (shared with card descriptions via STATUS_LABEL). */
  label: string;
  /** Tooltip text (receives the stack count). */
  describe: (value: number) => string;
  /** Tailwind colour classes for the pill. */
  classes: string;
}

export const STATUS_VISUALS: Record<StatusEffectType, StatusVisual> = {
  SHIELD: {
    Icon: Shield,
    label: STATUS_LABEL.SHIELD,
    describe: (v) => `Escudo: absorbe ${v} de daño no perforante`,
    classes: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/70'
  },
  BURN: {
    Icon: Flame,
    label: STATUS_LABEL.BURN,
    describe: (v) => `Quemadura (${v}): ${v} de daño perforante por ronda, luego -1`,
    classes: 'text-amber-300 border-amber-500/50 bg-amber-950/70'
  },
  SHOCK: {
    Icon: Zap,
    label: STATUS_LABEL.SHOCK,
    describe: (v) => `EMP (${v}): recibe daño amplificado; se consume al ser atacado`,
    classes: 'text-sky-300 border-sky-500/50 bg-sky-950/70'
  },
  CORROSION: {
    Icon: Skull,
    label: STATUS_LABEL.CORROSION,
    describe: (v) => `Corrosión (${v}): ${v} de daño por ronda (impacta el escudo primero), luego -1`,
    classes: 'text-lime-300 border-lime-500/50 bg-lime-950/70'
  },
  CLOAK: {
    Icon: EyeOff,
    label: STATUS_LABEL.CLOAK,
    describe: (v) => `Camuflaje (${v}): evade ${v} impacto(s)`,
    classes: 'text-purple-300 border-purple-500/50 bg-purple-950/70'
  },
  OVERCLOCK: {
    Icon: Cpu,
    label: STATUS_LABEL.OVERCLOCK,
    describe: (v) => `Sobrecarga (${v}): +${v} de daño al primer impacto del próximo ataque`,
    classes: 'text-pink-300 border-pink-500/50 bg-pink-950/70'
  },
  FOCUS: {
    Icon: Battery,
    label: STATUS_LABEL.FOCUS,
    describe: (v) => `Enfoque (${v}): +${v} de energía al inicio del próximo turno`,
    classes: 'text-yellow-300 border-yellow-500/50 bg-yellow-950/70'
  },
  VULNERABLE: {
    Icon: TriangleAlert,
    label: STATUS_LABEL.VULNERABLE,
    describe: (v) => `Vulnerable (${v}): recibe +25% de daño; -1 por ronda`,
    classes: 'text-rose-300 border-rose-500/50 bg-rose-950/70'
  },
  WEAK: {
    Icon: TrendingDown,
    label: STATUS_LABEL.WEAK,
    describe: (v) => `Débil (${v}): inflige -25% de daño; -1 por ronda`,
    classes: 'text-orange-300 border-orange-500/50 bg-orange-950/70'
  },
  REGENERATION: {
    Icon: HeartPulse,
    label: STATUS_LABEL.REGENERATION,
    describe: (v) => `Regeneración (${v}): cura ${v} HP al inicio del turno, luego -1`,
    classes: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/70'
  },
  STUN: {
    Icon: Ban,
    label: STATUS_LABEL.STUN,
    describe: (v) => `Aturdimiento (${v}): pierde ${v} acción(es). Los jefes son inmunes`,
    classes: 'text-slate-200 border-slate-400/60 bg-slate-800/80'
  },
  THORNS: {
    Icon: Grip,
    label: STATUS_LABEL.THORNS,
    describe: (v) => `Espinas (${v}): cada impacto enemigo devuelve ${v} de daño perforante`,
    classes: 'text-teal-300 border-teal-500/50 bg-teal-950/70'
  }
};

/** Display priority so the most tactically relevant statuses come first. */
const STATUS_ORDER: StatusEffectType[] = [
  'STUN',
  'CLOAK',
  'OVERCLOCK',
  'VULNERABLE',
  'WEAK',
  'SHOCK',
  'BURN',
  'CORROSION',
  'THORNS',
  'REGENERATION',
  'FOCUS',
  'SHIELD'
];

export const sortStatuses = (
  statuses: Partial<Record<StatusEffectType, number>> | undefined
): Array<[StatusEffectType, number]> => {
  if (!statuses) return [];
  return (Object.entries(statuses) as Array<[StatusEffectType, number | undefined]>)
    .filter(([type, value]) => (value || 0) > 0 && !!STATUS_VISUALS[type])
    .sort((a, b) => STATUS_ORDER.indexOf(a[0]) - STATUS_ORDER.indexOf(b[0]))
    .map(([type, value]) => [type, value || 0]);
};

interface StatusPillProps {
  type: StatusEffectType;
  value: number;
  /** Icon + number only (used inside the multi-enemy row). */
  compact?: boolean;
}

export const StatusPill: React.FC<StatusPillProps> = ({ type, value, compact = false }) => {
  const visual = STATUS_VISUALS[type];
  if (!visual || value <= 0) return null;
  const { Icon } = visual;

  return (
    <span
      title={visual.describe(value)}
      className={`inline-flex items-center gap-0.5 rounded-full border font-mono font-bold shadow-sm backdrop-blur-sm ${visual.classes} ${
        compact ? 'px-1 py-[1px] text-[9px]' : 'px-1.5 py-0.5 text-[10px] gap-1'
      }`}
    >
      <Icon className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      {!compact && <span className="tracking-wide">{visual.label}</span>}
      <span>{value}</span>
    </span>
  );
};

interface StatusRowProps {
  statuses: Partial<Record<StatusEffectType, number>> | undefined;
  compact?: boolean;
  className?: string;
}

export const StatusRow: React.FC<StatusRowProps> = ({ statuses, compact, className }) => {
  const entries = sortStatuses(statuses);
  if (entries.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center justify-center gap-0.5 ${className || ''}`}>
      {entries.map(([type, value]) => (
        <StatusPill key={type} type={type} value={value} compact={compact} />
      ))}
    </div>
  );
};
