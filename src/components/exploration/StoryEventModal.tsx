import React from 'react';
import { useGame } from '../../engine/GameContext';
import { StoryEventOption } from '../../types/game';
import { NpcAvatar } from './NpcAvatar';
import { ArtImage } from '../common/ArtImage';
import { eventScene } from '../../art/artPaths';
import { flagConditionHolds } from '../../data/story';
import { Terminal, CheckCircle2, ChevronRight, MessageSquareQuote } from 'lucide-react';

export const StoryEventModal: React.FC = () => {
  const {
    currentEvent,
    eventOutcome,
    resolveEventChoice,
    closeEventModal,
    credits,
    playerHp,
    storyFlags
  } = useGame();

  if (!currentEvent) return null;

  const canAffordOption = (opt: StoryEventOption): boolean => {
    if (!opt.check) return true;
    if (opt.check.type === 'CREDITS') return credits >= opt.check.value;
    if (opt.check.type === 'HP_MIN') return playerHp > opt.check.value;
    return true;
  };

  // v4: options gated by story flags are hidden, not disabled — the player
  // never sees a branch that belongs to a different Echo-4 path.
  const visibleOptions = currentEvent.options.filter((opt) =>
    flagConditionHolds(storyFlags, opt.requires)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentEvent.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-gradient-to-b from-[#0e1424] via-slate-950 to-black border-2 border-cyan-500/60 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.25)] flex flex-col">
        {/* Terminal Header Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-slate-900 border-b border-cyan-500/30 font-mono text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-cyan-300 uppercase tracking-wider">
              Enlace de Comunicación #EV-804
            </span>
          </div>
          <span className="text-[11px] text-slate-400 truncate max-w-[220px]">
            {currentEvent.location}
          </span>
        </div>

        {/* v4: painted scene banner when the art exists; nothing (the modal
            gradient) otherwise, so the v3 look is preserved. */}
        <ArtImage
          sources={eventScene(currentEvent.image)}
          alt={currentEvent.title}
          className="w-full h-28 sm:h-40 object-cover border-b border-cyan-500/30"
        />

        {/* Narrative Content Area */}
        <div className="p-6">
          {/* NPC Header & Holo-Avatar Banner */}
          {currentEvent.speakerName && (
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 mb-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-inner">
              <NpcAvatar
                avatarId={currentEvent.speakerAvatarId}
                color={currentEvent.speakerColor}
                name={currentEvent.speakerName}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-cyan-400">
                    Transmisión Entrante
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                </div>
                <h3 className="text-base font-bold font-cyber text-slate-100">
                  {currentEvent.speakerName}
                </h3>
                <p className="text-xs font-mono text-slate-400 mb-2">
                  {currentEvent.speakerTitle}
                </p>

                {currentEvent.speakerQuote && (
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/60 text-xs font-mono italic text-slate-200 flex items-start gap-2">
                    <MessageSquareQuote className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>"{currentEvent.speakerQuote}"</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Event Lore Description */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs sm:text-sm font-mono text-slate-300 leading-relaxed mb-6">
            <h4 className="text-sm font-bold font-cyber text-cyan-300 mb-1">
              {currentEvent.title}
            </h4>
            <p>{currentEvent.description}</p>
          </div>

          {/* If outcome is already generated */}
          {eventOutcome ? (
            <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-500/60 text-slate-200 mb-6 animate-in fade-in">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-cyan-300 mb-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                <span>RESOLUCIÓN DE LA TRANSMISIÓN:</span>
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
                ¿Qué protocolo deseas responder?
              </span>

              {visibleOptions.map((opt) => {
                const affordable = canAffordOption(opt);

                return (
                  <button
                    key={opt.id}
                    disabled={!affordable}
                    onClick={() => resolveEventChoice(opt)}
                    className={`w-full p-3.5 rounded-xl border text-left font-mono text-xs transition flex flex-col gap-1 ${
                      affordable
                        ? 'bg-slate-900/90 hover:bg-cyan-950/50 border-slate-700 hover:border-cyan-400 text-slate-200 shadow cursor-pointer active:scale-[0.99]'
                        : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{opt.text}</span>
                      {opt.requirementText && (
                        <span className={`text-[10px] px-2 py-0.5 rounded ${
                          affordable ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40' : 'bg-rose-950 text-rose-400 border border-rose-500/40'
                        }`}>
                          {opt.requirementText}
                        </span>
                      )}
                    </div>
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
