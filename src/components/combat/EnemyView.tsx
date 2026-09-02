import React from 'react';
import { Enemy, StatusEffectType } from '../../types/game';
import { 
  Shield, 
  Flame, 
  Zap, 
  Skull, 
  EyeOff, 
  Sword, 
  AlertTriangle,
  Radio,
  Cpu
} from 'lucide-react';

interface EnemyViewProps {
  enemy: Enemy;
  playerStatuses?: Partial<Record<StatusEffectType, number>>;
}

const renderStatusBadge = (type: StatusEffectType, value: number) => {
  if (value <= 0) return null;

  let icon = <Zap className="w-3.5 h-3.5" />;
  let color = 'text-yellow-400 border-yellow-500/50 bg-yellow-950/60';
  let label: string = type;

  switch (type) {
    case 'BURN':
      icon = <Flame className="w-3.5 h-3.5" />;
      color = 'text-amber-400 border-amber-500/50 bg-amber-950/60';
      label = `Quemadura (${value})`;
      break;
    case 'SHOCK':
      icon = <Zap className="w-3.5 h-3.5" />;
      color = 'text-cyan-400 border-cyan-500/50 bg-cyan-950/60';
      label = `EMP / Descarga (${value})`;
      break;
    case 'CORROSION':
      icon = <Skull className="w-3.5 h-3.5" />;
      color = 'text-lime-400 border-lime-500/50 bg-lime-950/60';
      label = `Corrosión Nanitos (${value})`;
      break;
    case 'CLOAK':
      icon = <EyeOff className="w-3.5 h-3.5" />;
      color = 'text-purple-300 border-purple-500/50 bg-purple-950/60';
      label = `Camuflaje (Evasión)`;
      break;
    case 'VULNERABLE':
      icon = <AlertTriangle className="w-3.5 h-3.5" />;
      color = 'text-rose-400 border-rose-500/50 bg-rose-950/60';
      label = `Vulnerable (+25% daño)`;
      break;
    case 'WEAK':
      icon = <Radio className="w-3.5 h-3.5" />;
      color = 'text-orange-400 border-orange-500/50 bg-orange-950/60';
      label = `Debilitado (-25% daño)`;
      break;
    case 'OVERCLOCK':
      icon = <Cpu className="w-3.5 h-3.5" />;
      color = 'text-pink-400 border-pink-500/50 bg-pink-950/60';
      label = `Sobrecarga (+${value} daño)`;
      break;
  }

  return (
    <div
      key={type}
      title={label}
      className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-mono font-semibold shadow backdrop-blur-sm ${color}`}
    >
      {icon}
      <span>{value}</span>
    </div>
  );
};

export const EnemyView: React.FC<EnemyViewProps> = ({ enemy, playerStatuses }) => {
  const hpPercent = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
  const isAttack = enemy.currentIntent.type === 'ATTACK';

  // Calculate true modified damage
  let predictedDamage: number | null = null;
  if (isAttack && enemy.currentIntent.value) {
    let dmg = enemy.currentIntent.value;
    if ((enemy.statuses.WEAK || 0) > 0) dmg = Math.round(dmg * 0.75);
    if ((enemy.statuses.OVERCLOCK || 0) > 0) dmg += enemy.statuses.OVERCLOCK!;
    if ((playerStatuses?.VULNERABLE || 0) > 0) dmg = Math.round(dmg * 1.25);
    if ((playerStatuses?.SHOCK || 0) > 0) dmg = Math.round(dmg * 1.25);
    predictedDamage = dmg;
  }

  const isHeavyAttack = isAttack && (predictedDamage ?? enemy.currentIntent.value ?? 0) >= 14;

  const intentDisplay = isAttack && predictedDamage !== null
    ? `${enemy.currentIntent.description.replace(/\(\d+.*?\)/, '').trim()} (${predictedDamage} de daño previsto)`
    : enemy.currentIntent.description;

  return (
    <div className="relative w-full max-w-md mx-auto flex flex-col items-center px-4 pt-2">
      {/* Enemy Intent Alert Banner (Dawncaster signature feature) */}
      <div 
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border mb-3 shadow-lg backdrop-blur-md text-xs font-mono tracking-wider transition-all duration-300 ${
          isHeavyAttack 
            ? 'bg-rose-950/80 border-rose-500 text-rose-200 animate-bounce' 
            : isAttack 
              ? 'bg-red-950/70 border-red-500/80 text-red-200' 
              : enemy.currentIntent.type === 'DEFEND'
                ? 'bg-cyan-950/70 border-cyan-500/80 text-cyan-200'
                : 'bg-purple-950/70 border-purple-500/80 text-purple-200'
        }`}
      >
        <span className="flex items-center justify-center p-1 rounded-full bg-slate-900 border border-white/20">
          {isAttack ? (
            <Sword className="w-4 h-4 text-red-400" />
          ) : enemy.currentIntent.type === 'DEFEND' ? (
            <Shield className="w-4 h-4 text-cyan-400" />
          ) : (
            <Zap className="w-4 h-4 text-amber-400" />
          )}
        </span>
        <span className="font-bold">
          INTENCIÓN: {intentDisplay}
        </span>
      </div>

      {/* Holographic Enemy Portrait Display */}
      <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-2xl border-2 border-cyan-500/40 bg-gradient-to-b from-slate-900/90 via-slate-950 to-black p-2 shadow-[0_0_30px_rgba(0,240,255,0.15)] flex flex-col items-center justify-center overflow-hidden">
        {/* Scanline CRT overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px] pointer-events-none opacity-60" />

        {/* Boss / Elite Tag */}
        {enemy.isBoss && (
          <div className="absolute top-1 right-1 px-2 py-0.5 bg-rose-600 border border-rose-400 rounded text-[9px] font-mono font-bold tracking-widest text-white shadow">
            JEFE FINAL
          </div>
        )}
        {enemy.isElite && (
          <div className="absolute top-1 right-1 px-2 py-0.5 bg-amber-600 border border-amber-400 rounded text-[9px] font-mono font-bold tracking-widest text-white shadow">
            ÉLITE
          </div>
        )}

        {/* Central Graphic Avatar or Real Generated Image */}
        <div className="relative flex items-center justify-center w-28 h-28 sm:w-36 sm:h-36 rounded-xl bg-slate-900/80 border border-white/10 shadow-inner overflow-hidden">
          {enemy.portrait === 'boss_nexus' ? (
            <img
              src="/images/boss_nexus.jpg"
              alt={enemy.name}
              className="w-full h-full object-cover rounded-xl"
            />
          ) : (
            <>
              <div className="absolute inset-0 rounded-xl bg-cyan-500/10 animate-pulse" />
              {enemy.isBoss ? (
                <Skull className="w-16 h-16 sm:w-20 sm:h-20 text-rose-500 filter drop-shadow-[0_0_12px_rgba(244,63,94,0.8)]" />
              ) : enemy.isElite ? (
                <AlertTriangle className="w-14 h-14 sm:w-16 sm:h-16 text-amber-400 filter drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
              ) : (
                <Cpu className="w-14 h-14 sm:w-16 sm:h-16 text-cyan-400 filter drop-shadow-[0_0_12px_rgba(6,182,212,0.8)]" />
              )}
            </>
          )}
        </div>

        {/* Shield Counter Badge on Avatar */}
        {enemy.shield > 0 && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-400 text-cyan-300 text-xs font-mono font-bold shadow-lg">
            <Shield className="w-3.5 h-3.5" />
            <span>{enemy.shield}</span>
          </div>
        )}
      </div>

      {/* Enemy Identity */}
      <div className="text-center mt-2">
        <h3 className="text-base sm:text-lg font-bold font-cyber text-slate-100 tracking-wider">
          {enemy.name}
        </h3>
        <p className="text-xs font-mono text-slate-400">{enemy.title}</p>
      </div>

      {/* HP & Shield Progress Bar */}
      <div className="w-full max-w-xs mt-2">
        <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
            Salud:
          </span>
          <span className="font-bold">
            {enemy.hp} / {enemy.maxHp}
          </span>
        </div>
        <div className="relative w-full h-3.5 bg-slate-950 rounded-full border border-slate-700/80 overflow-hidden shadow-inner">
          {/* Main HP Fill */}
          <div
            className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-red-500 transition-all duration-300"
            style={{ width: `${hpPercent}%` }}
          />
          {/* Shield Overlay bar */}
          {enemy.shield > 0 && (
            <div
              className="absolute inset-0 bg-cyan-400/40 border-r-2 border-cyan-300 transition-all duration-300"
              style={{ width: `${Math.min(100, (enemy.shield / enemy.maxHp) * 100)}%` }}
            />
          )}
        </div>
      </div>

      {/* Active Status Effects Row */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2.5 min-h-[1.5rem]">
        {Object.entries(enemy.statuses).map(([type, val]) =>
          renderStatusBadge(type as StatusEffectType, val || 0)
        )}
      </div>
    </div>
  );
};
