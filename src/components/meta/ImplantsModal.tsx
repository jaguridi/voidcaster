import React from 'react';
import { useGame } from '../../engine/GameContext';
import { Cpu, X } from 'lucide-react';

export const ImplantsModal: React.FC = () => {
  const { implants, isImplantsModalOpen, closeImplantsModal } = useGame();

  if (!isImplantsModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[85vh] bg-gradient-to-b from-[#0c1220] via-slate-950 to-black border-2 border-cyan-500/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2 text-cyan-400">
            <Cpu className="w-5 h-5" />
            <h2 className="text-lg font-bold font-cyber text-slate-100 tracking-wider">
              IMPLANTES CIBERNÉTICOS ACTIVOS ({implants.length})
            </h2>
          </div>

          <button
            onClick={closeImplantsModal}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Implants List */}
        <div className="flex-1 p-6 overflow-y-auto">
          {implants.length === 0 ? (
            <div className="text-center py-12 text-sm font-mono text-slate-500">
              No tienes implantes instalados aún. Derrota enemigos élite o visita la Bahía de Fabricación para adquirirlos.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {implants.map((imp) => (
                <div
                  key={imp.id}
                  className="p-4 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-start gap-3 shadow"
                >
                  <div className="p-2.5 rounded-lg bg-cyan-950 border border-cyan-500/50 text-cyan-300 shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold font-cyber text-slate-100">
                        {imp.name}
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-950 border border-cyan-500/40 text-cyan-300">
                        {imp.rarity}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-300 mt-1">
                      {imp.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
