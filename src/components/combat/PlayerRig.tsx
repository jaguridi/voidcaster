import React, { useEffect, useRef, useState } from 'react';
import { Weapon, StatusEffectType, EnergyType, DeployedUnit, CharacterClass } from '../../types/game';
import { StatusRow } from '../common/statusVisuals';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { classArt } from '../../art/artPaths';
import { Shield, Zap, Crosshair, Heart, Star, Timer, Bot, ShieldCheck, AlertTriangle } from 'lucide-react';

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
  /** Number of talents unlocked this run. */
  talentCount?: number;
  onShowTalents?: () => void;
  /** v4: persistent units on the field (oldest first). */
  deployables?: DeployedUnit[];
  /** v4: only used for the class portrait; absent art renders nothing. */
  characterClass?: CharacterClass | null;
  /** Net predicted HP loss from all enemy intents this turn (from getIntentPreviews). */
  incomingHpLoss?: number;
  /** True when at least one enemy intends an attack this turn. */
  hasIncomingAttack?: boolean;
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
  onUseWeapon,
  talentCount = 0,
  onShowTalents,
  deployables = [],
  characterClass,
  incomingHpLoss = 0,
  hasIncomingAttack = false
}) => {
  const hpPercent = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const cooldown = weapon.currentCooldown || 0;
  const weaponBlockedByCooldown = !canUseWeapon && cooldown > 0;

  // Brief hit-recoil / shield pulse feedback (purely visual)
  const prevHp = useRef(hp);
  const prevShield = useRef(shield);
  const [recoiling, setRecoiling] = useState(false);
  const [shieldFlashing, setShieldFlashing] = useState(false);

  useEffect(() => {
    if (hp < prevHp.current) {
      setRecoiling(true);
      const t = setTimeout(() => setRecoiling(false), 340);
      prevHp.current = hp;
      return () => clearTimeout(t);
    }
    prevHp.current = hp;
  }, [hp]);

  useEffect(() => {
    if (shield > prevShield.current) {
      setShieldFlashing(true);
      const t = setTimeout(() => setShieldFlashing(false), 400);
      prevShield.current = shield;
      return () => clearTimeout(t);
    }
    prevShield.current = shield;
  }, [shield]);

  const weaponStatShort = weapon.damage
    ? `${weapon.damage}D`
    : weapon.shield
      ? `+${weapon.shield}E`
      : null;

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
    <>
      {/* v4: deployed units. Renders nothing (no layout change) with none out. */}
      {deployables.length > 0 && (
        <div className="w-full max-w-2xl mx-auto px-2 sm:px-4 flex items-center justify-center gap-1.5 flex-wrap">
          {deployables.map((unit) => (
            <span
              key={unit.instanceId}
              title={`${unit.spec.name} — ${unit.turnsLeft} turno(s) restantes`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 font-mono text-[10px] font-bold shadow"
            >
              <LucideIcon name={unit.spec.icon} fallback={Bot} className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[92px]">{unit.spec.name}</span>
              <span className="flex items-center gap-0.5" aria-label={`${unit.turnsLeft} turnos restantes`}>
                {Array.from({ length: Math.max(unit.turnsLeft, unit.spec.turns) }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 h-1.5 rounded-full border ${
                      idx < unit.turnsLeft
                        ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                        : 'bg-slate-900 border-slate-700'
                    }`}
                  />
                ))}
              </span>
            </span>
          ))}
        </div>
      )}

      <div className={`w-full max-w-3xl mx-auto px-2 sm:px-4 py-1.5 flex flex-row flex-wrap sm:flex-nowrap items-center justify-between gap-2 bg-slate-950/85 border-t border-slate-800/80 backdrop-blur-md rounded-t-xl ${recoiling ? 'hit-recoil' : ''} ${shieldFlashing ? 'shield-flash' : ''}`}>
      {/* Player HP, Shield, and Statuses — also the spawn anchor for combat FX. */}
      <div data-player-anchor className="flex-1 min-w-[140px] sm:min-w-[200px]">
        <div className="flex items-center justify-between text-[11px] font-mono mb-0.5 gap-1">
          <div className="flex items-center gap-1.5 text-slate-200">
            {characterClass && (
              <ArtImage
                sources={classArt(characterClass.avatarImage)}
                alt={characterClass.name}
                className="w-6 h-6 rounded border border-cyan-500/50 object-cover shrink-0"
              />
            )}
            <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="font-bold tabular-nums">HP: {hp}/{maxHp}</span>
          </div>

          <div className="flex items-center gap-1">
            {hasIncomingAttack && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-full border font-mono text-[9.5px] font-bold tabular-nums ${
                  incomingHpLoss > 0
                    ? 'bg-rose-950/85 border-rose-500/70 text-rose-200'
                    : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                }`}
                title={
                  incomingHpLoss > 0
                    ? `Daño neto previsto a tu HP al terminar turno: -${incomingHpLoss}`
                    : 'Tu escudo y camuflaje absorben todos los ataques previstos este turno'
                }
              >
                {incomingHpLoss > 0 ? (
                  <>
                    <AlertTriangle className="w-2.5 h-2.5" />
                    <span>-{incomingHpLoss}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-2.5 h-2.5" />
                    <span>Cubierto</span>
                  </>
                )}
              </span>
            )}
            {shield > 0 && (
              <span className="flex items-center gap-0.5 text-cyan-300 font-bold px-1.5 rounded-full bg-cyan-950/80 border border-cyan-500/60 shadow text-[10px]">
                <Shield className="w-3 h-3" />
                <span>+{shield}</span>
              </span>
            )}
            {talentCount > 0 && (
              <button
                type="button"
                onClick={onShowTalents}
                title={`Talentos activos: ${talentCount}`}
                className="flex items-center gap-0.5 text-violet-300 font-bold px-1.5 rounded-full bg-violet-950/70 border border-violet-500/50 shadow text-[10px] hover:border-violet-300 transition"
              >
                <Star className="w-3 h-3" />
                <span>{talentCount}</span>
              </button>
            )}
          </div>
        </div>

        {/* Health Bar */}
        <div className="relative w-full h-2 sm:h-2.5 bg-slate-900 rounded-full border border-slate-700 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 transition-all duration-300"
            style={{ width: `${hpPercent}%` }}
          />
          {shield > 0 && (
            <div
              className="absolute inset-y-0 left-0 bg-cyan-400/40 border-r-2 border-cyan-300 transition-all duration-300"
              style={{ width: `${Math.min(100, (shield / Math.max(1, maxHp)) * 100)}%` }}
            />
          )}
        </div>

        {/* Player buffs / debuffs — every status the engine can put on you */}
        <StatusRow statuses={statuses} compact className="justify-start mt-0.5" />
      </div>

      {/* Center Energy Shards Display */}
      <div className="flex flex-col items-center justify-center px-2 py-0.5 bg-slate-900/90 border border-cyan-500/30 rounded-lg shadow">
        <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400">
          Energía
        </span>
        <div className="flex items-center gap-1 my-0.5">
          {Array.from({ length: Math.max(energy, maxEnergy) }).map((_, idx) => {
            const isFilled = idx < energy;
            return (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded border transition-all duration-300 flex items-center justify-center ${
                  isFilled
                    ? `${getEnergyColor(primaryEnergy)} border-white`
                    : 'bg-slate-950 border-slate-700 opacity-40'
                }`}
              >
                {isFilled && <Zap className="w-2.5 h-2.5 text-white" />}
              </div>
            );
          })}
        </div>
        <span className="text-[10px] font-mono font-bold text-slate-200 tabular-nums">
          {energy} / {maxEnergy}
        </span>
      </div>

      {/* Active Equipped Weapon Slot */}
      <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700/80 px-2.5 py-1 rounded-lg shadow">
        <div className="text-left hidden sm:block">
          <div className="text-[11px] font-bold font-cyber text-slate-100 flex items-center gap-1">
            <Crosshair className="w-3 h-3 text-cyan-400 shrink-0" />
            <span className="truncate max-w-[160px]">{weapon.name}</span>
          </div>
          {weaponBlockedByCooldown ? (
            <div className="text-[9px] font-mono text-amber-400 flex items-center gap-0.5">
              <Timer className="w-2.5 h-2.5" />
              <span>Recarga: {cooldown}</span>
            </div>
          ) : (
            <div className="text-[9.5px] font-mono text-slate-400 truncate max-w-[165px]">
              {weapon.damage ? `${weapon.damage} daño` : ''}{weapon.statusType && weapon.statusValue ? ` · +${weapon.statusValue} ${weapon.statusType}` : ''}
            </div>
          )}
        </div>

        <button
          onClick={canUseWeapon ? onUseWeapon : undefined}
          disabled={!canUseWeapon}
          aria-label={`Usar arma ${weapon.name} (${weapon.energyCost} energía). ${weapon.description}`}
          className={`px-2.5 min-h-[40px] rounded border font-mono text-[11px] font-bold transition-all duration-200 flex flex-col items-center justify-center gap-0.5 ${
            canUseWeapon
              ? 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white border-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.4)] cursor-pointer active:scale-95'
              : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed opacity-70'
          }`}
          title={
            weaponBlockedByCooldown
              ? `${weapon.name}: ${weapon.description} — Recarga: ${cooldown} turno(s)`
              : `${weapon.name}: ${weapon.description} [Atajo: W]`
          }
        >
          <span className="flex items-center gap-1">
            <span>ARMA</span>
            <span className="px-1 bg-black/40 rounded text-[9px]">{weapon.energyCost}E</span>
            {weaponStatShort && (
              <span className="sm:hidden px-1 bg-cyan-950/80 border border-cyan-400/50 rounded text-[8.5px] text-cyan-200">
                {weaponStatShort}
              </span>
            )}
          </span>
          {weaponBlockedByCooldown && (
            <span className="text-[8px] text-amber-400 font-mono sm:hidden">Recarga: {cooldown}</span>
          )}
        </button>
      </div>
      </div>
    </>
  );
};
