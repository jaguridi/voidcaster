import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { matchingResonances, cardTags, TAG_LABELS } from '../../data/resonances';
import { LucideIcon } from '../common/LucideIcon';
import { Card, CyberwareImplant } from '../../types/game';
import { Gift, Cpu, X, Ban, Star, ChevronsUp } from 'lucide-react';

const RARITY_THEME: Record<string, string> = {
  COMMON: 'bg-slate-900 border-slate-600 text-slate-300',
  UNCOMMON: 'bg-emerald-950 border-emerald-500/60 text-emerald-300',
  RARE: 'bg-cyan-950 border-cyan-500/60 text-cyan-300',
  LEGENDARY: 'bg-amber-950 border-amber-500/60 text-amber-300'
};

export const RewardModal: React.FC = () => {
  const {
    cardRewardChoices,
    implantRewardChoices,
    claimImplantReward,
    claimCardReward,
    skipReward,
    level,
    xpToNextLevel,
    pendingLevelUps
    , implants
  } = useGame();

  const implantChoices: CyberwareImplant[] = implantRewardChoices || [];
  const cardChoices: Card[] = cardRewardChoices || [];
  const implantPending = implantChoices.length > 0;
  const lockHint = 'Resuelve primero el implante';

  const xpPercent = xpToNextLevel
    ? Math.max(0, Math.min(100, (xpToNextLevel.current / Math.max(1, xpToNextLevel.required)) * 100))
    : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-300">
      <div className="w-full max-w-3xl my-auto bg-gradient-to-b from-[#0e1424] via-slate-950 to-black border-2 border-cyan-500/80 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.3)] p-5 sm:p-6 flex flex-col items-center">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1 text-cyan-400">
          <Gift className="w-6 h-6" />
          <h2 className="text-lg sm:text-2xl font-bold font-cyber text-slate-100 tracking-wider text-center">
            BOTÍN DE COMBATE RECUPERADO
          </h2>
        </div>

        {/* Level / XP telemetry */}
        <div className="w-full max-w-md flex items-center gap-2 my-3">
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-950/70 border border-violet-500/50 text-violet-200 font-mono text-[11px] font-bold whitespace-nowrap">
            <Star className="w-3 h-3 text-violet-300" />
            Nivel {level}
          </span>
          <div className="flex-1 h-2 rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-500"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
            {xpToNextLevel ? `${xpToNextLevel.current}/${xpToNextLevel.required} XP` : 'NIVEL MÁXIMO'}
          </span>
        </div>

        {pendingLevelUps > 0 && (
          <div className="w-full max-w-md mb-3 px-3 py-1.5 rounded-xl bg-violet-950/50 border border-violet-500/50 text-violet-200 font-mono text-[11px] flex items-center gap-1.5">
            <ChevronsUp className="w-3.5 h-3.5" />
            <span>¡Subida de nivel disponible! Elegirás talento al cerrar esta pantalla.</span>
          </div>
        )}

        {/* Elite implant choice — must be resolved before taking a card */}
        {implantPending && (
          <div className="w-full max-w-2xl mb-5 p-4 rounded-2xl bg-cyan-950/30 border-2 border-cyan-500/60 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-cyan-300">
              <Cpu className="w-5 h-5" />
              <h3 className="text-sm font-bold font-cyber tracking-wider">
                Implante de élite: elige uno
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {implantChoices.map((imp) => (
                <button
                  key={imp.id}
                  type="button"
                  onClick={() => claimImplantReward(imp.id)}
                  className="group flex items-start gap-3 p-3 min-h-[44px] rounded-xl bg-slate-900/80 border border-slate-700/80 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(0,240,255,0.25)] transition text-left cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950 border border-cyan-500/50 text-cyan-300 shrink-0">
                    <LucideIcon name={imp.icon} fallback={Cpu} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-bold font-cyber text-slate-100 truncate">
                        {imp.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${
                          RARITY_THEME[imp.rarity] || RARITY_THEME.COMMON
                        }`}
                      >
                        {imp.rarity}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-300 leading-snug">
                      {imp.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => claimImplantReward(null)}
              className="mt-3 w-full min-h-[40px] rounded-xl bg-slate-900 border border-slate-700 hover:border-rose-500 text-slate-400 hover:text-rose-300 font-mono text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              <span>Rechazar implantes</span>
            </button>
          </div>
        )}

        <p className="text-xs font-mono text-slate-400 mb-4 text-center">
          {implantPending
            ? lockHint
            : 'Elige 1 protocolo o armamento para integrar permanentemente en tu mazo neuronal:'}
        </p>

        {/* Card Choices */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          {cardChoices.map((card) => (
            <div key={card.id} className="flex flex-col items-center">
              <div className={implantPending ? 'opacity-50 grayscale pointer-events-none' : ''}>
                <CardView card={card} />
                <p className="reward-synergy">{matchingResonances(card, implants).length
                  ? `Conecta con: ${matchingResonances(card, implants).map(r => r.name).join(', ')}`
                  : cardTags(card).map(t => TAG_LABELS[t]).join(' · ')}</p>
              </div>
              <button
                type="button"
                disabled={implantPending}
                  onClick={() => !implantPending && claimCardReward(card)}
                  aria-label={implantPending ? `${lockHint}: ${card.name}` : `Elegir ${card.name}`}
                title={implantPending ? lockHint : undefined}
                className={`mt-2 w-full min-h-[40px] rounded-lg font-mono font-bold text-xs tracking-wide shadow transition ${
                  implantPending
                    ? 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                    : 'bg-cyan-600 hover:bg-cyan-500 text-slate-950 cursor-pointer active:scale-95'
                }`}
              >
                {implantPending ? lockHint : 'Elegir Esta Carta'}
              </button>
            </div>
          ))}
        </div>

        {/* Skip Reward Button */}
        <button
          type="button"
          disabled={implantPending}
          onClick={() => !implantPending && skipReward()}
          title={implantPending ? lockHint : undefined}
          className={`px-5 min-h-[40px] rounded-xl border font-mono text-xs transition flex items-center gap-1.5 ${
            implantPending
              ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
              : 'bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-400 hover:text-slate-200 cursor-pointer'
          }`}
        >
          <X className="w-4 h-4" />
          <span>{implantPending ? lockHint : 'Saltar selección de carta'}</span>
        </button>
      </div>
    </div>
  );
};
