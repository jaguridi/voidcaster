import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { GLOSSARY, GlossaryEntry } from '../../data/glossary';
import { upgradeCard } from '../../data/cards';
import { X, Sparkles, BookOpen, ArrowUpCircle } from 'lucide-react';

export const CardInspectorModal: React.FC = () => {
  const { inspectedCard, closeCardInspector } = useGame();

  if (!inspectedCard) return null;

  // Extract relevant keywords and statuses from the card
  const relevantEntries: GlossaryEntry[] = [];

  // Energy Affinity entry
  if (GLOSSARY[inspectedCard.energyType]) {
    relevantEntries.push(GLOSSARY[inspectedCard.energyType]);
  }

  // Keywords entries
  inspectedCard.keywords?.forEach(kw => {
    if (GLOSSARY[kw] && !relevantEntries.some(e => e.id === kw)) {
      relevantEntries.push(GLOSSARY[kw]);
    }
  });

  // Statuses applied entries
  inspectedCard.statusesApplied?.forEach(st => {
    if (GLOSSARY[st.type] && !relevantEntries.some(e => e.id === st.type)) {
      relevantEntries.push(GLOSSARY[st.type]);
    }
  });

  // Self statuses entries
  inspectedCard.selfStatusesApplied?.forEach(st => {
    if (GLOSSARY[st.type] && !relevantEntries.some(e => e.id === st.type)) {
      relevantEntries.push(GLOSSARY[st.type]);
    }
  });

  // Upgrade preview
  const nextLevelPreview = upgradeCard({ ...inspectedCard });

  return (
    <div 
      onClick={closeCardInspector}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-gradient-to-b from-[#0e1424] via-slate-950 to-black border-2 border-cyan-500/70 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.3)] flex flex-col overflow-hidden"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-cyan-500/30 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-cyan-950 border border-cyan-400 text-cyan-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold font-cyber text-slate-100 tracking-wider">
                ANÁLISIS TÁCTICO DE HABILIDAD
              </h3>
              <p className="text-[11px] font-mono text-cyan-400">
                Desglose detallado de mecánicas, efectos y escalado (Estilo Dawncaster)
              </p>
            </div>
          </div>

          <button
            onClick={closeCardInspector}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Left Card Showcase, Right Glossary Breakdown */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Left: Holographic Card Preview & Upgrade Status */}
          <div className="flex flex-col items-center gap-3 shrink-0">
            <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
              Estado Actual (Nivel {inspectedCard.level})
            </span>
            <CardView card={inspectedCard} isPlayable={false} />

            {/* Next Upgrade Stats Diff Preview */}
            <div className="w-48 p-3 rounded-xl bg-slate-950/80 border border-amber-500/40 text-xs font-mono">
              <div className="flex items-center gap-1 text-amber-400 font-bold mb-1">
                <ArrowUpCircle className="w-3.5 h-3.5" />
                <span>Mejora en Forja (+1):</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {nextLevelPreview.description}
              </p>
              {inspectedCard.level >= 2 && (
                <span className="mt-1 text-[9px] text-cyan-400 block font-bold">
                  ★ Carta al Nivel Máximo
                </span>
              )}
            </div>
          </div>

          {/* Right: Glossary Definition Cards */}
          <div className="flex-1 w-full space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Glosario de Mecánicas y Efectos Asociados:</span>
            </h4>

            {relevantEntries.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-400 text-center">
                Esta carta no contiene palabras clave complejas. Aplica directamente sus valores de daño o defensa.
              </div>
            ) : (
              relevantEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 shadow transition hover:border-cyan-500/50"
                  style={{ borderLeftWidth: '4px', borderLeftColor: entry.color }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span 
                      className="text-xs font-bold font-cyber"
                      style={{ color: entry.color }}
                    >
                      {entry.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-950 border border-slate-700 text-slate-400">
                      {entry.tag}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-300 leading-relaxed">
                    {entry.description}
                  </p>
                </div>
              ))
            )}

            {/* Quick Tip */}
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-[11px] font-mono text-cyan-300/90 leading-relaxed mt-4">
              💡 <strong>Consejo Táctico:</strong> Puedes mantener presionado cualquier naipe o hacer clic derecho en cualquier momento para abrir este panel de información técnica.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
