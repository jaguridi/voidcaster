import React, { useEffect, useState } from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { CardType } from '../../types/game';
import { Layers, X } from 'lucide-react';
import { BuildSummary } from '../common/BuildSummary';

export const DeckInspectorModal: React.FC = () => {
  const { deck, implants, selectedClass, talents, isDeckModalOpen, closeDeckModal } = useGame();
  const [filter, setFilter] = useState<CardType | 'ALL'>('ALL');

  useEffect(() => {
    if (!isDeckModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDeckModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDeckModalOpen, closeDeckModal]);

  if (!isDeckModalOpen) return null;

  const filteredDeck = filter === 'ALL' 
    ? deck 
    : deck.filter(c => c.type === filter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Registro del mazo neural (${deck.length} cartas)`}
      onClick={e => { if (e.target === e.currentTarget) closeDeckModal(); }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-gradient-to-b from-[#0c1220] via-slate-950 to-black border-2 border-cyan-500/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2 text-cyan-400">
            <Layers className="w-5 h-5" />
            <h2 className="text-lg font-bold font-cyber text-slate-100 tracking-wider">
              REGISTRO DEL MAZO NEURAL ({deck.length} Cartas)
            </h2>
          </div>

          <button
            onClick={closeDeckModal}
            aria-label="Cerrar registro del mazo"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="px-6 py-3 overflow-y-auto max-h-60 shrink-0"><BuildSummary deck={deck} implants={implants} weapon={selectedClass?.weapon} talents={talents} /></div>
        <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-800/80 overflow-x-auto text-xs font-mono">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg border transition ${
              filter === 'ALL'
                ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Todas ({deck.length})
          </button>
          <button
            onClick={() => setFilter('ATTACK')}
            className={`px-3 py-1.5 rounded-lg border transition ${
              filter === 'ATTACK'
                ? 'bg-red-950 border-red-500 text-red-300 font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Ataques ({deck.filter(c => c.type === 'ATTACK').length})
          </button>
          <button
            onClick={() => setFilter('PROTOCOL')}
            className={`px-3 py-1.5 rounded-lg border transition ${
              filter === 'PROTOCOL'
                ? 'bg-blue-950 border-blue-500 text-blue-300 font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Protocolos ({deck.filter(c => c.type === 'PROTOCOL').length})
          </button>
          <button
            onClick={() => setFilter('DEPLOYABLE')}
            className={`px-3 py-1.5 rounded-lg border transition ${
              filter === 'DEPLOYABLE'
                ? 'bg-emerald-950 border-emerald-500 text-emerald-300 font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Desplegables ({deck.filter(c => c.type === 'DEPLOYABLE').length})
          </button>
          <button
            onClick={() => setFilter('MALWARE')}
            className={`px-3 py-1.5 rounded-lg border transition ${
              filter === 'MALWARE'
                ? 'bg-rose-950 border-rose-500 text-rose-300 font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Malware ({deck.filter(c => c.type === 'MALWARE').length})
          </button>
        </div>

        {/* Card Grid Container */}
        <div className="flex-1 p-6 overflow-y-auto">
          {filteredDeck.length === 0 ? (
            <div className="text-center py-12 text-sm font-mono text-slate-500">
              No hay cartas que coincidan con este filtro.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 justify-items-center">
              {filteredDeck.map((card) => (
                <CardView key={card.id} card={card} compact />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
