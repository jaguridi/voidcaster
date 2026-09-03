import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CHARACTER_CLASSES } from '../../data/classes';
import { Talent } from '../../types/game';
import { LucideIcon } from '../common/LucideIcon';
import { Star, ChevronsUp, Sparkles } from 'lucide-react';

const TIER_LABELS: Record<number, string> = {
  1: 'RANGO I',
  2: 'RANGO II',
  3: 'RANGO III'
};

const TIER_THEME: Record<number, string> = {
  1: 'bg-slate-900 border-slate-600 text-slate-300',
  2: 'bg-cyan-950 border-cyan-500/70 text-cyan-300',
  3: 'bg-violet-950 border-violet-500/70 text-violet-300'
};

export const LevelUpModal: React.FC = () => {
  const { level, talentChoices, chooseTalent, pendingLevelUps } = useGame();

  const choices: Talent[] = talentChoices || [];

  const getClassLabel = (classId?: string) => {
    if (!classId) return 'Genérico';
    return CHARACTER_CLASSES.find((c) => c.id === classId)?.name || classId;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-md p-4 animate-in fade-in duration-300 overflow-y-auto">
      <div className="w-full max-w-3xl my-auto bg-gradient-to-b from-[#120e24] via-slate-950 to-black border-2 border-violet-500/80 rounded-2xl shadow-[0_0_50px_rgba(168,85,247,0.35)] p-5 sm:p-6 flex flex-col items-center">
        {/* Header */}
        <div className="w-16 h-16 rounded-full bg-violet-950 border-2 border-violet-400 flex items-center justify-center mb-3 shadow-[0_0_25px_rgba(168,85,247,0.6)]">
          <ChevronsUp className="w-8 h-8 text-violet-300 animate-bounce" />
        </div>

        <h2 className="text-xl sm:text-2xl font-bold font-cyber text-slate-100 tracking-wider text-center">
          NIVEL {level} ALCANZADO
        </h2>
        <p className="text-xs font-mono text-violet-300 mt-1 mb-1">Elige un talento</p>
        {pendingLevelUps > 1 && (
          <p className="text-[11px] font-mono text-slate-400 mb-2">
            Quedan {pendingLevelUps - 1} subida(s) de nivel después de esta.
          </p>
        )}
        <p className="text-[11px] font-mono text-slate-500 mb-5 text-center">
          La mejora es permanente durante esta incursión. No se puede omitir.
        </p>

        {/* Talent choices */}
        {choices.length === 0 ? (
          <div className="w-full max-w-md text-center">
            <p className="text-xs font-mono text-slate-400 mb-4">
              No quedan talentos disponibles para tu operativo en este rango.
            </p>
            <button
              onClick={() => chooseTalent('')}
              className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-mono font-bold text-xs tracking-wider transition cursor-pointer"
            >
              CONTINUAR
            </button>
          </div>
        ) : (
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
            {choices.map((talent) => (
              <button
                key={talent.id}
                type="button"
                onClick={() => chooseTalent(talent.id)}
                className="group relative flex flex-col items-center text-center gap-2 p-4 min-h-[44px] rounded-2xl bg-gradient-to-b from-slate-900/95 to-[#0b0f1c] border-2 border-slate-700/80 hover:border-violet-400 hover:shadow-[0_0_25px_rgba(168,85,247,0.35)] transition-all duration-200 transform hover:-translate-y-1 active:scale-[0.98] cursor-pointer"
              >
                {/* Tier + class badges */}
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold tracking-widest ${
                      TIER_THEME[talent.tier] || TIER_THEME[1]
                    }`}
                  >
                    {TIER_LABELS[talent.tier] || `RANGO ${talent.tier}`}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold truncate max-w-[60%] ${
                      talent.classId
                        ? 'bg-cyan-950 border-cyan-500/60 text-cyan-300'
                        : 'bg-slate-900 border-slate-600 text-slate-400'
                    }`}
                  >
                    {getClassLabel(talent.classId)}
                  </span>
                </div>

                {/* Icon */}
                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-violet-950/60 border border-violet-500/50 text-violet-300 shadow-inner group-hover:shadow-[0_0_18px_rgba(168,85,247,0.5)] transition">
                  <LucideIcon name={talent.icon} className="w-7 h-7" />
                </div>

                <h3 className="text-sm font-bold font-cyber text-slate-100 leading-tight">
                  {talent.name}
                </h3>
                <p className="text-[11px] font-mono text-slate-300 leading-snug">
                  {talent.description}
                </p>

                {talent.stackable && (
                  <span className="inline-flex items-center gap-1 text-[9px] font-mono text-amber-300">
                    <Sparkles className="w-2.5 h-2.5" />
                    Acumulable
                  </span>
                )}

                <span className="mt-auto pt-2 w-full text-[11px] font-mono font-bold text-violet-300 group-hover:text-violet-200 flex items-center justify-center gap-1">
                  <Star className="w-3 h-3" />
                  SELECCIONAR
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
