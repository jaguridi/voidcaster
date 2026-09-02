import React, { useRef } from 'react';
import { Card, EnergyType } from '../../types/game';
import { 
  Crosshair, 
  Shield, 
  Flame, 
  Cpu, 
  Zap, 
  Skull, 
  Layers, 
  Sparkles,
  Radio,
  Info
} from 'lucide-react';
import { useGame } from '../../engine/GameContext';

interface CardViewProps {
  card: Card;
  isPlayable?: boolean;
  effectiveCost?: number;
  compact?: boolean;
  onClick?: () => void;
}

const getEnergyTheme = (type: EnergyType) => {
  switch (type) {
    case 'KINETIC':
      return {
        border: 'border-red-500/80 shadow-[0_0_15px_rgba(239,68,68,0.25)]',
        activeGlow: 'hover:shadow-[0_0_25px_rgba(239,68,68,0.6)] hover:border-red-400',
        badge: 'bg-red-950 border-red-500 text-red-300',
        accent: 'text-red-400',
        bgGradient: 'from-red-950/40 via-[#0d121f] to-[#080b12]'
      };
    case 'PLASMA':
      return {
        border: 'border-amber-500/80 shadow-[0_0_15px_rgba(245,158,11,0.25)]',
        activeGlow: 'hover:shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:border-amber-400',
        badge: 'bg-amber-950 border-amber-500 text-amber-300',
        accent: 'text-amber-400',
        bgGradient: 'from-amber-950/40 via-[#0d121f] to-[#080b12]'
      };
    case 'CYBER':
      return {
        border: 'border-cyan-500/80 shadow-[0_0_15px_rgba(6,182,212,0.25)]',
        activeGlow: 'hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] hover:border-cyan-400',
        badge: 'bg-cyan-950 border-cyan-500 text-cyan-300',
        accent: 'text-cyan-400',
        bgGradient: 'from-cyan-950/40 via-[#0d121f] to-[#080b12]'
      };
    case 'VOID':
      return {
        border: 'border-purple-500/80 shadow-[0_0_15px_rgba(168,85,247,0.25)]',
        activeGlow: 'hover:shadow-[0_0_25px_rgba(168,85,247,0.6)] hover:border-purple-400',
        badge: 'bg-purple-950 border-purple-500 text-purple-300',
        accent: 'text-purple-400',
        bgGradient: 'from-purple-950/40 via-[#0d121f] to-[#080b12]'
      };
    default:
      return {
        border: 'border-slate-500/80 shadow-[0_0_15px_rgba(148,163,184,0.25)]',
        activeGlow: 'hover:shadow-[0_0_25px_rgba(148,163,184,0.6)] hover:border-slate-300',
        badge: 'bg-slate-900 border-slate-500 text-slate-300',
        accent: 'text-slate-300',
        bgGradient: 'from-slate-800/40 via-[#0d121f] to-[#080b12]'
      };
  }
};

const getCardIcon = (card: Card) => {
  if (card.type === 'MALWARE') return <Radio className="w-8 h-8 text-pink-400" />;
  if (card.keywords?.includes('SIPHON')) return <Skull className="w-8 h-8 text-purple-400" />;
  if (card.energyType === 'PLASMA') return <Flame className="w-8 h-8 text-amber-400" />;
  if (card.energyType === 'CYBER') return <Cpu className="w-8 h-8 text-cyan-400" />;
  if (card.shield && card.shield > 0) return <Shield className="w-8 h-8 text-cyan-400" />;
  if (card.type === 'ATTACK') return <Crosshair className="w-8 h-8 text-red-400" />;
  if (card.energyGain) return <Zap className="w-8 h-8 text-yellow-400" />;
  return <Layers className="w-8 h-8 text-slate-400" />;
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  isPlayable = false,
  effectiveCost,
  compact = false,
  onClick
}) => {
  const { openCardInspector } = useGame();
  const theme = getEnergyTheme(card.energyType);
  const cost = effectiveCost !== undefined ? effectiveCost : card.energyCost;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPress = useRef(false);

  const startPress = () => {
    isLongPress.current = false;
    timerRef.current = setTimeout(() => {
      isLongPress.current = true;
      openCardInspector(card);
    }, 380);
  };

  const cancelPress = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleClick = () => {
    if (isLongPress.current) {
      isLongPress.current = false;
      return;
    }
    if (isPlayable && onClick) {
      onClick();
    }
  };

  return (
    <div
      onClick={handleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        openCardInspector(card);
      }}
      onTouchStart={startPress}
      onTouchEnd={cancelPress}
      onTouchMove={cancelPress}
      onMouseDown={startPress}
      onMouseUp={cancelPress}
      onMouseLeave={cancelPress}
      className={`relative select-none transition-all duration-200 transform rounded-xl border-2 bg-gradient-to-b ${theme.bgGradient} ${theme.border} ${
        compact 
          ? 'w-40 h-56 p-2 text-xs' 
          : 'w-48 h-64 sm:w-52 sm:h-72 p-3 text-sm'
      } ${
        isPlayable 
          ? `cursor-pointer ${theme.activeGlow} hover:-translate-y-3 hover:scale-105 active:scale-95` 
          : 'opacity-85 filter saturate-90 cursor-help'
      } flex flex-col justify-between overflow-hidden shadow-2xl backdrop-blur-md`}
    >
      {/* High-tech circuit corner overlays */}
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/20 pointer-events-none rounded-tr-lg" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/20 pointer-events-none rounded-bl-lg" />

      {/* Top Header: Energy Cost & Title & Inspector Trigger */}
      <div className="flex items-start justify-between gap-1 z-10">
        {/* Cost Hexagon */}
        <div className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg border-2 font-bold font-mono text-base sm:text-lg shadow-lg shrink-0 ${theme.badge} ${
          effectiveCost !== undefined && effectiveCost < card.energyCost ? 'text-green-400 border-green-400' : ''
        }`}>
          {cost}
        </div>

        {/* Title & Level */}
        <div className="flex-1 text-right">
          <div className="flex items-center justify-end gap-1">
            <div className="font-bold tracking-wide text-slate-100 font-cyber leading-tight text-xs sm:text-sm line-clamp-2">
              {card.name}
            </div>
            {/* Quick Inspect Icon Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openCardInspector(card);
              }}
              title="Inspeccionar efectos y mecánicas (Mantener presionado)"
              className="p-0.5 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition shrink-0"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-1 text-[10px] uppercase font-mono tracking-wider text-slate-400">
            <span>{card.type}</span>
            {card.level > 0 && (
              <span className="text-amber-400 font-bold flex items-center">
                <Sparkles className="w-2.5 h-2.5 inline mr-0.5" />+{card.level}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Card Art Center Visualizer */}
      <div className="relative my-auto flex flex-col items-center justify-center py-2">
        <div className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-950/80 border border-white/10 shadow-inner">
          <div className="absolute inset-0 rounded-full animate-pulse opacity-30 bg-current" style={{ color: theme.accent }} />
          {getCardIcon(card)}
        </div>

        {/* Keywords tags row */}
        {card.keywords && card.keywords.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-1 mt-2">
            {card.keywords.map(kw => (
              <span
                key={kw}
                className="px-1.5 py-0.5 text-[9px] font-mono font-bold tracking-wide bg-slate-900/90 text-cyan-300 border border-cyan-500/40 rounded"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Description text area */}
      <div className="z-10 bg-slate-950/70 border border-white/10 rounded-lg p-2 backdrop-blur-sm">
        <p className="text-[11px] sm:text-xs text-slate-200 leading-snug font-medium text-center">
          {card.description}
        </p>
      </div>

      {/* Flavor text footer */}
      {card.flavorText && !compact && (
        <div className="mt-1 text-[9px] font-mono text-slate-400/80 italic text-center truncate px-1">
          "{card.flavorText}"
        </div>
      )}

      {/* Playable pulse border indicator */}
      {isPlayable && (
        <div className="absolute inset-0 rounded-xl border border-cyan-400/40 pointer-events-none animate-pulse" />
      )}
    </div>
  );
};
