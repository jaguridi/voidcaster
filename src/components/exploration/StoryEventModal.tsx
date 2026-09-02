import React from 'react';
import { useGame } from '../../engine/GameContext';
import { StoryEventOption } from '../../types/game';
import { Terminal, CheckCircle2, ChevronRight } from 'lucide-react';

export const StoryEventModal: React.FC = () => {
  const {
    currentEvent,
    eventOutcome,
    resolveEventChoice,
    closeEventModal,
    credits,
    playerHp
  } = useGame();

  if (!currentEvent) return null;

  const canAffordOption = (opt: StoryEventOption): boolean => {
    if (!opt.check) return true;
    if (opt.check.type === 'CREDITS') return credits >= opt.check.value;
    if (opt.check.type === 'HP_MIN') return playerHp > opt.check.value;
    return true;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-gradient-to-b from-[#0e1424] via-slate-950 to-black border-2 border-cyan-500/60 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.25)] overflow-hidden flex flex-col">
        {/* Terminal Header Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-cyan-500/30 font-mono text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-cyan-300 uppercase tracking-wider">Terminal de Registro #EV-804</span>
          </div>
          <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
            {currentEvent.location}
          </span>
        </div>

        {/* Narrative Content Area */}
        <div className="p-6">
          <h2 className="text-xl font-bold font-cyber text-slate-100 tracking-wide mb-2">
            {currentEvent.title}
          </h2>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-sm font-mono text-slate-300 leading-relaxed mb-6">
            <p>{currentEvent.description}</p>
          </div>

          {/* If outcome is already generated */}
          {eventOutcome ? (
            <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-500/60 text-slate-200 mb-6">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-300 mb-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                <span>RESOLUCIÓN DEL EVENTO:</span>
              </div>
              <p className="text-sm font-mono leading-relaxed">{eventOutcome}</p>

              <button
                onClick={closeEventModal}
                className="w-full mt-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono font-bold text-xs tracking-wider shadow transition cursor-pointer active:scale-95 flex items-center justify-center gap-2"
              >
                <span>CONTINUAR INCURSIÓN</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            /* Story Choices */
            <div className="flex flex-col gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                ¿Qué protocolo deseas ejecutar?
              </span>

              {currentEvent.options.map((opt) => {
                const affordable = canAffordOption(opt);

                return (
                  <button
                    key={opt.id}
                    onClick={affordable ? () => resolveEventChoice(opt) : undefined}
                    disabled={!affordable}
                    className={`p-3.5 rounded-xl border font-mono text-xs text-left transition-all duration-150 flex items-center justify-between gap-3 ${
                      affordable
                        ? 'bg-slate-900/90 hover:bg-slate-850 border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white shadow hover:shadow-[0_0_15px_rgba(0,240,255,0.2)] cursor-pointer active:scale-[0.98]'
                        : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="font-bold text-slate-200">{opt.text}</div>
                      {opt.requirementText && (
                        <div className="text-[10px] text-amber-400 mt-0.5">
                          {opt.requirementText}
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
