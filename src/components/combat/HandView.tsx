import React from 'react';
import { Card } from '../../types/game';
import { CardView } from './CardView';
import { Layers, Trash2 } from 'lucide-react';

interface HandViewProps {
  hand: Card[];
  energy: number;
  drawCount: number;
  discardCount: number;
  exhaustCount: number;
  canPlayCard: (card: Card) => boolean;
  getCardEffectiveCost: (card: Card) => number;
  onPlayCard: (cardId: string) => void;
}

export const HandView: React.FC<HandViewProps> = ({
  hand,
  drawCount,
  discardCount,
  exhaustCount,
  canPlayCard,
  getCardEffectiveCost,
  onPlayCard
}) => {
  return (
    <div className="relative w-full max-w-4xl mx-auto px-2 pb-1 pt-0.5 flex flex-col items-center">
      {/* Piles telemetry indicators */}
      <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 px-3 mb-1">
        <div className="flex items-center gap-1 bg-slate-900/80 border border-slate-700/60 px-2 py-0.5 rounded-full shadow">
          <Layers className="w-3 h-3 text-cyan-400" />
          <span>Robo:</span>
          <span className="font-bold text-cyan-300">{drawCount}</span>
        </div>

        <div className="flex items-center gap-2">
          {exhaustCount > 0 && (
            <div className="flex items-center gap-1 bg-slate-900/80 border border-purple-800/60 px-2 py-0.5 rounded-full shadow text-purple-300">
              <span>Purgadas:</span>
              <span className="font-bold text-purple-400">{exhaustCount}</span>
            </div>
          )}
          <div className="flex items-center gap-1 bg-slate-900/80 border border-slate-700/60 px-2 py-0.5 rounded-full shadow">
            <Trash2 className="w-3 h-3 text-amber-400" />
            <span>Descarte:</span>
            <span className="font-bold text-amber-300">{discardCount}</span>
          </div>
        </div>
      </div>

      {/* Hand Cards Fan Container */}
      <div className="relative w-full min-h-[16rem] sm:min-h-[18rem] flex items-end justify-center overflow-visible pb-0.5">
        {hand.length === 0 ? (
          <div className="text-sm font-mono text-slate-500 py-12 italic">
            [Mano vacía - Pasa de turno o roba cartas]
          </div>
        ) : (
          <div className="flex flex-nowrap items-end justify-start sm:justify-center gap-2 w-full overflow-x-auto pb-2 px-2 scrollbar-thin scrollbar-thumb-cyan-500/30 snap-x">
            {hand.map((card) => {
              const playable = canPlayCard(card);
              const cost = getCardEffectiveCost(card);

              return (
                <div 
                  key={card.id} 
                  className="shrink-0 snap-center transition-all duration-200 hover:z-20 transform hover:-translate-y-3 active:scale-95"
                >
                  <CardView
                    card={card}
                    isPlayable={playable}
                    effectiveCost={cost}
                    onClick={() => onPlayCard(card.id)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
