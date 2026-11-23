import React from 'react';
import { Enemy, IntentType } from '../../types/game';
import { IntentPreview } from '../../engine/CombatEngine';
import { StatusRow, STATUS_VISUALS } from '../common/statusVisuals';
import { IconComponent } from '../common/LucideIcon';
import { ArtImage } from '../common/ArtImage';
import { enemyArt } from '../../art/artPaths';
import {
  Shield,
  ShieldOff,
  Skull,
  TriangleAlert,
  Cpu,
  Swords,
  TrendingUp,
  HeartPulse,
  UserPlus,
  Bug,
  Ban,
  Bot,
  Ghost,
  Crosshair,
  Boxes,
  Heart,
  Crown,
  Orbit,
  Atom,
  Mountain,
  Target,
  EyeOff
} from 'lucide-react';

interface EnemyViewProps {
  enemy: Enemy;
  isTargeted: boolean;
  onSelect: () => void;
  /** Single source of truth for the threat forecast (CombatEngine.getIntentPreview). */
  preview: IntentPreview;
  /** Denser layout used when more than one enemy is on screen. */
  compact?: boolean;
}

// ---------------------------------------------------------------------------
// Portrait fallbacks: role icon map keyed by the `portrait` string shipped by
// data/enemies.ts. Only `boss_nexus` has a real image; everything else renders
// an icon whose silhouette telegraphs the enemy role.
// ---------------------------------------------------------------------------

type PortraitVisual = { Icon: IconComponent; color: string };

const PORTRAIT_MAP: Record<string, PortraitVisual> = {
  // Bosses
  boss_nexus: { Icon: Skull, color: 'text-rose-400' },
  boss_malakor: { Icon: Crown, color: 'text-rose-400' },
  boss_singularity: { Icon: Orbit, color: 'text-violet-300' },
  // Machines / drones
  bot: { Icon: Bot, color: 'text-cyan-300' },
  drone: { Icon: Bot, color: 'text-cyan-300' },
  turret: { Icon: Target, color: 'text-orange-300' },
  // Tanks
  mech: { Icon: Shield, color: 'text-sky-300' },
  sentinel: { Icon: Shield, color: 'text-sky-300' },
  bastion: { Icon: Shield, color: 'text-sky-300' },
  juggernaut: { Icon: Shield, color: 'text-amber-300' },
  colossus: { Icon: Mountain, color: 'text-amber-300' },
  construct: { Icon: Boxes, color: 'text-sky-300' },
  // Strikers / raiders
  striker: { Icon: Swords, color: 'text-red-300' },
  raider: { Icon: Crosshair, color: 'text-orange-300' },
  // Stealth / controllers
  assassin: { Icon: Ghost, color: 'text-purple-300' },
  phantom: { Icon: Ghost, color: 'text-purple-300' },
  spectre: { Icon: EyeOff, color: 'text-purple-300' },
  // Support
  medic: { Icon: HeartPulse, color: 'text-emerald-300' },
  // Bio-mechanical / cyber
  synth: { Icon: Cpu, color: 'text-cyan-300' },
  cyborg: { Icon: Cpu, color: 'text-cyan-300' },
  chimera: { Icon: Bug, color: 'text-lime-300' },
  core: { Icon: Atom, color: 'text-cyan-300' }
};

/** Fallback patterns so new portrait ids still get a sensible icon. */
const PORTRAIT_PATTERNS: Array<[RegExp, IconComponent, string]> = [
  [/boss|singularity|malakor|nexus|overseer|warlord/i, Skull, 'text-rose-400'],
  [/colossus|sentinel|mech|tank|bastion|juggernaut|titan/i, Shield, 'text-sky-300'],
  [/assassin|stalker|ghost|shade|phantom|spectre/i, Ghost, 'text-purple-300'],
  [/turret|sentry/i, Target, 'text-orange-300'],
  [/drone|bot|servitor/i, Bot, 'text-cyan-300'],
  [/raider|scavenger|hunter|marauder|striker/i, Crosshair, 'text-orange-300'],
  [/swarm|nano|spore|cluster|hive|construct/i, Boxes, 'text-lime-300'],
  [/medic|support|healer|priest|warden/i, HeartPulse, 'text-emerald-300'],
  [/core|reactor/i, Atom, 'text-cyan-300'],
  [/cyborg|chimera|synth/i, Cpu, 'text-cyan-300']
];

const getPortraitVisual = (enemy: Enemy): PortraitVisual => {
  const direct = PORTRAIT_MAP[enemy.portrait];
  if (direct) return direct;

  for (const [pattern, Icon, color] of PORTRAIT_PATTERNS) {
    if (pattern.test(enemy.portrait || '') || pattern.test(enemy.id || '')) {
      return { Icon, color };
    }
  }
  if (enemy.isBoss) return { Icon: Skull, color: 'text-rose-400' };
  if (enemy.isElite) return { Icon: TriangleAlert, color: 'text-amber-400' };
  if (enemy.isSummon) return { Icon: UserPlus, color: 'text-violet-300' };
  return { Icon: Cpu, color: 'text-cyan-400' };
};

// ---------------------------------------------------------------------------
// Intent visuals
// ---------------------------------------------------------------------------

const INTENT_ICONS: Record<IntentType, IconComponent> = {
  ATTACK: Swords,
  DEFEND: Shield,
  BUFF: TrendingUp,
  CHARGE: Cpu,
  DEBUFF: TriangleAlert,
  HEAL: HeartPulse,
  SUMMON: UserPlus,
  MALWARE: Bug,
  STUN: Ban
};

const INTENT_THEME: Record<IntentType, string> = {
  ATTACK: 'bg-red-950/80 border-red-500/80 text-red-100',
  DEFEND: 'bg-cyan-950/80 border-cyan-500/80 text-cyan-100',
  BUFF: 'bg-fuchsia-950/80 border-fuchsia-500/80 text-fuchsia-100',
  CHARGE: 'bg-pink-950/80 border-pink-500/80 text-pink-100',
  DEBUFF: 'bg-purple-950/80 border-purple-500/80 text-purple-100',
  HEAL: 'bg-emerald-950/80 border-emerald-500/80 text-emerald-100',
  SUMMON: 'bg-violet-950/80 border-violet-500/80 text-violet-100',
  MALWARE: 'bg-slate-900/90 border-slate-500/80 text-slate-100',
  STUN: 'bg-slate-900/90 border-slate-400/80 text-slate-100'
};

export const EnemyView: React.FC<EnemyViewProps> = ({
  enemy,
  isTargeted,
  onSelect,
  preview,
  compact = false
}) => {
  const prevIntegrity = React.useRef(enemy.hp + enemy.shield);
  const [hitFlash, setHitFlash] = React.useState(false);

  React.useEffect(() => {
    const total = enemy.hp + enemy.shield;
    if (total < prevIntegrity.current) {
      setHitFlash(true);
      const timer = setTimeout(() => setHitFlash(false), 340);
      prevIntegrity.current = total;
      return () => clearTimeout(timer);
    }
    prevIntegrity.current = total;
  }, [enemy.hp, enemy.shield]);

  const hpPercent = Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
  const shieldPercent = Math.max(0, Math.min(100, (enemy.shield / Math.max(1, enemy.maxHp)) * 100));

  const intentType: IntentType = preview?.type || enemy.currentIntent.type;
  const IntentIcon = INTENT_ICONS[intentType] || Swords;
  const intentTheme = INTENT_THEME[intentType] || INTENT_THEME.ATTACK;

  const perHit = preview?.perHit ?? 0;
  const hits = Math.max(1, preview?.hits ?? 1);
  const hpLoss = preview?.hpLoss ?? 0;
  const blocked = preview?.blocked ?? 0;
  const isAttack = intentType === 'ATTACK';
  const isHeavy = isAttack && hpLoss >= 14;

  const phaseName = (enemy.isBoss || enemy.isElite)
    ? enemy.phases?.[enemy.currentPhase]?.name
    : undefined;

  const statusVisual = preview?.statusType ? STATUS_VISUALS[preview.statusType] : undefined;
  const StatusIcon = statusVisual?.Icon;

  const { Icon: PortraitIcon, color: portraitColor } = getPortraitVisual(enemy);

  const intentTooltip = [
    preview?.description || enemy.currentIntent.description,
    isAttack ? `Daño previsto: ${hpLoss} HP` : null,
    blocked > 0 ? `Escudo absorbe: ${blocked}` : null,
    preview?.pierce ? 'Perforante: ignora tu escudo' : null
  ]
    .filter(Boolean)
    .join(' • ');

  // Intent value line (icon + numbers), identical logic for both densities.
  const renderIntentValue = () => {
    switch (intentType) {
      case 'ATTACK':
        return (
          <span className="font-bold tabular-nums">
            {perHit}
            {hits > 1 && <span className="opacity-90">×{hits}</span>}
          </span>
        );
      case 'DEFEND':
        return <span className="font-bold tabular-nums">+{preview?.shieldGain ?? 0}</span>;
      case 'HEAL':
        return <span className="font-bold tabular-nums">+{preview?.healAmount ?? 0}</span>;
      case 'SUMMON':
        return (
          <span className="font-bold truncate max-w-[64px]">
            {preview?.summonName || preview?.summonId || 'Refuerzo'}
          </span>
        );
      case 'MALWARE':
        return <span className="font-bold tabular-nums">×{preview?.total || perHit || 1}</span>;
      default:
        return preview?.statusValue ? (
          <span className="font-bold tabular-nums">{preview.statusValue}</span>
        ) : null;
    }
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isTargeted}
      /* Spawn anchor for combat FX (ParticleSystem resolves this rect). */
      data-enemy-id={enemy.instanceId}
      title={`${enemy.name} — ${intentTooltip}`}
      className={`group relative flex flex-col items-center rounded-xl border transition-all duration-200 min-h-[40px] cursor-pointer text-left ${
        compact ? 'w-full px-1 pt-3.5 pb-1.5 gap-1' : 'w-full max-w-[280px] px-2 pt-4 pb-2 gap-1.5'
      } ${
        isTargeted
          ? 'bg-cyan-950/40 border-cyan-400 ring-2 ring-cyan-400/70 target-pulse'
          : 'bg-slate-950/60 border-slate-700/70 hover:border-cyan-500/60 active:scale-[0.98]'
      } ${hitFlash ? 'hit-recoil' : ''}`}
    >
      {/* Targeting marker */}
      <span
        className={`absolute -top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-1.5 py-[1px] rounded-full border text-[8px] font-mono font-bold tracking-widest whitespace-nowrap transition ${
          isTargeted
            ? 'bg-cyan-500 border-cyan-200 text-slate-950 shadow-[0_0_10px_rgba(0,240,255,0.8)]'
            : 'bg-slate-900 border-slate-700 text-slate-500'
        }`}
      >
        {isTargeted ? 'OBJETIVO' : 'FIJAR'}
      </span>

      {/* Intent pill — the only source of threat numbers (getIntentPreview) */}
      <div
        className={`w-full flex flex-col items-center rounded-lg border shadow backdrop-blur-md ${intentTheme} ${
          compact ? 'px-1 py-0.5' : 'px-2 py-1'
        } ${isHeavy ? 'animate-pulse ring-1 ring-rose-400' : ''}`}
      >
        <div className={`flex items-center justify-center flex-wrap gap-x-1 gap-y-0.5 font-mono ${compact ? 'text-[10px]' : 'text-xs'}`}>
          <IntentIcon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
          {renderIntentValue()}

          {/* Pierce glyph: ignores your shield */}
          {preview?.pierce && (
            <ShieldOff
              className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-rose-300`}
            />
          )}

          {/* Status glyph with stacks */}
          {StatusIcon && (preview?.statusValue || 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-amber-200">
              <StatusIcon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
              <span className="font-bold tabular-nums">{preview?.statusValue}</span>
            </span>
          )}

          {/* Summon glyph when an attack/other intent also spawns something */}
          {intentType !== 'SUMMON' && preview?.summonId && (
            <UserPlus className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-violet-200`} />
          )}

          {/* Defend / heal glyphs attached to non-primary intents */}
          {intentType !== 'DEFEND' && (preview?.shieldGain || 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-cyan-200">
              <Shield className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
              <span className="font-bold tabular-nums">{preview?.shieldGain}</span>
            </span>
          )}
          {intentType !== 'HEAL' && (preview?.healAmount || 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-emerald-200">
              <HeartPulse className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
              <span className="font-bold tabular-nums">{preview?.healAmount}</span>
            </span>
          )}
        </div>

        {/* Predicted HP loss (and what your shield eats) */}
        {isAttack && (
          <div className={`flex items-center justify-center gap-1 font-mono ${compact ? 'text-[9px]' : 'text-[10px]'}`}>
            <span className="inline-flex items-center gap-0.5 text-rose-200 font-bold">
              <Heart className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
              -{hpLoss}
            </span>
            {blocked > 0 && (
              <span className="inline-flex items-center gap-0.5 text-cyan-300/90">
                <Shield className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
                {blocked}
              </span>
            )}
          </div>
        )}

        {/* Full description only when there is room (single enemy) */}
        {!compact && (
          <span className="text-[10px] font-mono opacity-80 text-center leading-tight line-clamp-2">
            {preview?.description || enemy.currentIntent.description}
          </span>
        )}
      </div>

      {/* Portrait */}
      <div
        className={`relative rounded-xl border bg-gradient-to-b from-slate-900/90 via-slate-950 to-black overflow-hidden flex items-center justify-center shrink-0 ${
          compact ? 'w-20 h-16 sm:w-28 sm:h-20' : 'w-28 h-24 sm:w-40 sm:h-28'
        } ${isTargeted ? 'border-cyan-400/80' : 'border-slate-700/70'}`}
      >
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px] pointer-events-none opacity-60" />

        {/* Generated portrait when the file exists (v4 art pipeline), the role
            icon otherwise — identical to v3 while the art set is missing. */}
        <ArtImage
          sources={enemyArt(enemy.id)}
          alt={enemy.name}
          className="w-full h-full object-cover"
          fallback={
            <>
              <div className="absolute inset-0 bg-cyan-500/10 animate-pulse" />
              <PortraitIcon
                className={`${compact ? 'w-7 h-7' : 'w-10 h-10 sm:w-12 sm:h-12'} ${portraitColor} relative filter drop-shadow-[0_0_10px_rgba(6,182,212,0.7)]`}
              />
            </>
          }
        />

        {/* Rank tag */}
        {(enemy.isBoss || enemy.isElite) && (
          <span
            className={`absolute top-0 right-0 px-1 rounded-bl text-[7px] font-mono font-bold tracking-widest text-white ${
              enemy.isBoss ? 'bg-rose-600' : 'bg-amber-600'
            }`}
          >
            {enemy.isBoss ? 'JEFE' : 'ÉLITE'}
          </span>
        )}
        {enemy.isSummon && (
          <span className="absolute top-0 right-0 px-1 rounded-bl bg-violet-600 text-[7px] font-mono font-bold tracking-widest text-white">
            REFUERZO
          </span>
        )}

        {/* Shield badge */}
        {enemy.shield > 0 && (
          <span className="absolute bottom-0 left-0 inline-flex items-center gap-0.5 px-1 rounded-tr bg-cyan-950/95 border-t border-r border-cyan-400/70 text-cyan-200 text-[9px] font-mono font-bold">
            <Shield className="w-2.5 h-2.5" />
            {enemy.shield}
          </span>
        )}
      </div>

      {/* Identity */}
      <div className="w-full text-center px-0.5">
        <h3
          className={`font-bold font-cyber text-slate-100 leading-tight truncate ${
            compact ? 'text-[11px]' : 'text-sm sm:text-base'
          }`}
        >
          {enemy.name}
        </h3>
        {!compact && (
            <p className="text-[10px] font-mono text-slate-400 truncate">{enemy.title}</p>
          )}
          {compact && <p className="enemy-role">{enemy.isBoss ? 'Jefe' : enemy.title.split(' — ')[0]}</p>}
        {phaseName && (
          <p
            className={`inline-flex items-center gap-0.5 mt-0.5 px-1 rounded border border-amber-500/50 bg-amber-950/60 text-amber-300 font-mono font-bold truncate max-w-full ${
              compact ? 'text-[8px]' : 'text-[10px]'
            }`}
            title={`Fase actual: ${phaseName}`}
          >
            <Crown className={compact ? 'w-2 h-2 shrink-0' : 'w-2.5 h-2.5 shrink-0'} />
            <span className="truncate">{phaseName}</span>
          </p>
        )}
      </div>

      {/* HP + shield bar */}
      <div className="w-full px-0.5">
        <div
          className={`relative w-full bg-slate-950 rounded-full border border-slate-700/80 overflow-hidden shadow-inner ${
            compact ? 'h-2' : 'h-3'
          }`}
        >
          <div
            className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-red-500 transition-all duration-300"
            style={{ width: `${hpPercent}%` }}
          />
          {enemy.shield > 0 && (
            <div
              className="absolute inset-y-0 left-0 bg-cyan-400/40 border-r-2 border-cyan-300 transition-all duration-300"
              style={{ width: `${shieldPercent}%` }}
            />
          )}
        </div>
        <div
          className={`flex items-center justify-center gap-1 font-mono text-slate-300 tabular-nums ${
            compact ? 'text-[9px]' : 'text-[11px]'
          }`}
        >
          <span className="font-bold">{enemy.hp}</span>
          <span className="text-slate-500">/ {enemy.maxHp}</span>
        </div>
      </div>

      {/* Per-enemy statuses */}
      <StatusRow statuses={enemy.statuses} compact={compact} className="min-h-[0.9rem]" />
    </button>
  );
};
