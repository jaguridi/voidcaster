import React from 'react';
import { Weapon, StatusEffectType, EnergyType } from '../../types/game';
import { 
  Shield, 
  Flame, 
  Zap, 
  EyeOff, 
  Cpu, 
  Activity, 
  Crosshair,
  Heart
} from 'lucide-react';

interface PlayerRigProps {
  hp: number;
  maxHp: number;
  shield: number;
  energy: number;
  maxEnergy: number;
  primaryEnergy: EnergyType;
  weapon: Weapon;
  statuses: Partial<Record<StatusEffectType, number>>;
  canUseWeapon: boolean;
  onUseWeapon: () => void;
}

export const PlayerRig: React.FC<PlayerRigProps> = ({
  hp,
  maxHp,
  shield,
  energy,
  maxEnergy,
  primaryEnergy,
  weapon,
  statuses,
  canUseWeapon,
  onUseWeapon
}) => {
  const hpPercent = Math.max(0, Math.min(100, (hp / maxHp) * 100));

  const getEnergyColor = (type: EnergyType) => {
    switch (type) {
      case 'KINETIC': return 'text-red-400 bg-red-600 shadow-[0_0_12px_rgba(239,68,68,0.8)]';
      case 'PLASMA': return 'text-amber-400 bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.8)]';
      case 'CYBER': return 'text-cyan-400 bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.8)]';
      case 'VOID': return 'text-purple-400 bg-purple-600 shadow-[0_0_12px_rgba(168,85,247,0.8)]';
      default: return 'text-slate-300 bg-slate-500 shadow-[0_0_12px_rgba(148,163,184,0.8)]';
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-950/70 border-t border-slate-800/80 backdrop-blur-md rounded-t-2xl">
      {/* Player HP, Shield, and Statuses */}
      <div className="flex-1 w-full">
        <div className="flex items-center justify-between text-xs font-mono mb-1">
          <div className="flex items-center gap-1 text-slate-200">
            <Heart className="w-4 h-4 text-rose-500" />
            <span className="font-bold">HP: {hp} / {maxHp}</span>
          </div>

          {shield > 0 && (
            <div className="flex items-center gap-1 text-cyan-300 font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/60 shadow">
              <Shield className="w-3.5 h-3.5" />
              <span>+{shield} Escudo</span>
            </div>
          )}
        </div>

        {/* Health Bar */}
        <div className="relative w-full h-3 bg-slate-900 rounded-full border border-slate-700 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 transition-all duration-300"
            style={{ width: `${hpPercent}%` }}
          />
          {shield > 0 && (
            <div
              className="absolute inset-0 bg-cyan-400/40 border-r-2 border-cyan-300 transition-all duration-300"
              style={{ width: `${Math.min(100, (shield / maxHp) * 100)}%` }}
            />
          )}
        </div>

        {/* Player Buffs/Debuffs */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          {statuses.CLOAK && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-950 text-purple-300 border border-purple-500 flex items-center gap-1">
              <EyeOff className="w-3 h-3" /> Camuflaje ({statuses.CLOAK})
            </span>
          )}
          {statuses.OVERCLOCK && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-pink-950 text-pink-300 border border-pink-500 flex items-center gap-1">
              <Cpu className="w-3 h-3" /> +{statuses.OVERCLOCK} Sobrecarga
            </span>
          )}
          {statuses.REGENERATION && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500 flex items-center gap-1">
              <Activity className="w-3 h-3" /> +{statuses.REGENERATION} Regen
            </span>
          )}
          {statuses.BURN && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-500 flex items-center gap-1">
              <Flame className="w-3 h-3" /> {statuses.BURN} Quemadura
            </span>
          )}
        </div>
      </div>

      {/* Center Energy Shards Display */}
      <div className="flex flex-col items-center justify-center px-3 py-1 bg-slate-900/90 border border-cyan-500/30 rounded-xl shadow-lg">
        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 mb-1">
          Energía
        </span>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: Math.max(energy, maxEnergy) }).map((_, idx) => {
            const isFilled = idx < energy;
            return (
              <div
                key={idx}
                className={`w-5 h-5 rounded-md border transition-all duration-300 flex items-center justify-center ${
                  isFilled
                    ? `${getEnergyColor(primaryEnergy)} border-white`
                    : 'bg-slate-950 border-slate-700 opacity-40'
                }`}
              >
                {isFilled && <Zap className="w-3 h-3 text-white" />}
              </div>
            );
          })}
        </div>
        <span className="text-xs font-mono font-bold text-slate-200 mt-1">
          {energy} / {maxEnergy}
        </span>
      </div>

      {/* Active Equipped Weapon Slot (Dawncaster Signature) */}
      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 bg-slate-900/90 border border-slate-700/80 p-2 rounded-xl shadow">
        <div className="text-left mr-1">
          <div className="text-xs font-bold font-cyber text-slate-100 flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            <span>{weapon.name}</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
            {weapon.description}
          </div>
        </div>

        <button
          onClick={canUseWeapon ? onUseWeapon : undefined}
          disabled={!canUseWeapon}
          className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
            canUseWeapon
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white border-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.4)] cursor-pointer active:scale-95'
              : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed opacity-60'
          }`}
        >
          <span>DISPARAR</span>
          <span className="px-1 py-0.2 bg-black/40 rounded text-[10px]">
            {weapon.energyCost}E
          </span>
        </button>
      </div>
    </div>
  );
};
