import React from 'react';
import { useGame } from '../../engine/GameContext';
import { LucideIcon } from '../common/LucideIcon';
import { ArtImage } from '../common/ArtImage';
import { implantArt } from '../../art/artPaths';
import { CyberwareImplant, Talent } from '../../types/game';
import { Cpu, X, Star } from 'lucide-react';

const TIER_LABELS: Record<number, string> = {
  1: 'RANGO I',
  2: 'RANGO II',
  3: 'RANGO III'
};

export const ImplantsModal: React.FC = () => {
  const { implants, talents, level, isImplantsModalOpen, closeImplantsModal } = useGame();

  if (!isImplantsModalOpen) return null;

  const implantList: CyberwareImplant[] = implants || [];
  const talentList: Talent[] = talents || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[85vh] bg-gradient-to-b from-[#0c1220] via-slate-950 to-black border-2 border-cyan-500/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-900/60 gap-2">
          <div className="flex items-center gap-2 text-cyan-400 min-w-0">
            <Cpu className="w-5 h-5 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold font-cyber text-slate-100 tracking-wider truncate">
              AUMENTOS ACTIVOS
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-violet-950/70 border border-violet-500/50 text-violet-200 font-mono text-[10px] font-bold whitespace-nowrap">
              Nivel {level}
            </span>
          </div>

          <button
            onClick={closeImplantsModal}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 p-5 overflow-y-auto space-y-6">
          {/* Implants */}
          <section>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Implantes Cibernéticos ({implantList.length})</span>
            </h3>

            {implantList.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-center text-xs font-mono text-slate-500">
                No tienes implantes instalados aún. Derrota enemigos élite o visita la Bahía de Fabricación para adquirirlos.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {implantList.map((imp) => (
                  <div
                    key={imp.id}
                    className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-start gap-3 shadow"
                  >
                    <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-cyan-950 border border-cyan-500/50 text-cyan-300 shrink-0 overflow-hidden">
                      <ArtImage
                        sources={implantArt(imp.id)}
                        alt={imp.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        fallback={<LucideIcon name={imp.icon} fallback={Cpu} className="w-5 h-5" />}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold font-cyber text-slate-100 truncate">
                          {imp.name}
                        </h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-950 border border-cyan-500/40 text-cyan-300 shrink-0">
                          {imp.rarity}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-300 mt-1">{imp.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Talents */}
          <section>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
              <Star className="w-4 h-4 text-violet-400" />
              <span>Talentos ({talentList.length})</span>
            </h3>

            {talentList.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-center text-xs font-mono text-slate-500">
                Aún no has subido de nivel. Gana experiencia en combate para desbloquear talentos.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {talentList.map((talent) => (
                  <div
                    key={talent.id}
                    className="p-3.5 rounded-xl bg-slate-900/80 border border-violet-700/50 flex items-start gap-3 shadow"
                  >
                    <div className="p-2.5 rounded-lg bg-violet-950 border border-violet-500/50 text-violet-300 shrink-0">
                      <LucideIcon name={talent.icon} className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold font-cyber text-slate-100 truncate">
                          {talent.name}
                        </h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-950 border border-violet-500/40 text-violet-300 shrink-0">
                          {TIER_LABELS[talent.tier] || `RANGO ${talent.tier}`}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-300 mt-1">{talent.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
