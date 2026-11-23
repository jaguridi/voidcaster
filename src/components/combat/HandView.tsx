import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Card } from '../../types/game';
import { CardView } from './CardView';
import { Layers, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';

export interface HandCardLivePreview {
  predictedDamage: number | null;
  predictedShield: number | null;
  triggersResonance: boolean;
  isLethal: boolean;
}

interface HandViewProps {
  hand: Card[];
  energy: number;
  drawCount: number;
  discardCount: number;
  exhaustCount: number;
  armedId?: string | null;
  cardPreviews?: Record<string, HandCardLivePreview>;
  canPlayCard: (card: Card) => boolean;
  getCardEffectiveCost: (card: Card) => number;
  onPlayCard: (cardId: string) => void;
  onHoverCard?: (cardId: string | null) => void;
}

/** Pixels scrolled by one arrow tap (about one card plus its gap). */
const SCROLL_STEP = 210;

export const HandView: React.FC<HandViewProps> = ({
  hand,
  drawCount,
  discardCount,
  exhaustCount,
  armedId = null,
  cardPreviews,
  canPlayCard,
  getCardEffectiveCost,
  onPlayCard,
  onHoverCard
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // The hand never centres by clipping: cards centre with auto margins when they
  // fit and scroll (with arrows, wheel or swipe) when they do not. This keeps
  // every card reachable on narrow screens and with 6–7 cards in hand.
  const updateOverflow = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanScrollLeft(prev => (prev === left ? prev : left));
    setCanScrollRight(prev => (prev === right ? prev : right));
  }, []);

  useEffect(() => {
    updateOverflow();
    const el = scrollerRef.current;
    if (!el) return;

    const onScroll = () => updateOverflow();
    el.addEventListener('scroll', onScroll, { passive: true });

    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      el.scrollLeft += event.deltaY;
      event.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateOverflow) : null;
    observer?.observe(el);
    window.addEventListener('resize', updateOverflow);

    return () => {
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      observer?.disconnect();
      window.removeEventListener('resize', updateOverflow);
    };
  }, [updateOverflow, hand.length]);

  const scrollBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="relative w-full max-w-6xl mx-auto px-2 pb-1 pt-0.5 flex flex-col items-center">
      {/* Piles telemetry indicators */}
      <div className="w-full max-w-4xl flex items-center justify-between text-[11px] font-mono text-slate-400 px-3 mb-0.5">
        <div className="flex items-center gap-1 bg-slate-900/80 border border-slate-700/60 px-2 py-0.5 rounded-full shadow">
          <Layers className="w-3 h-3 text-cyan-400" />
          <span>Robo:</span>
          <span className="font-bold text-cyan-300">{drawCount}</span>
        </div>

        <div className="flex items-center gap-2">
          {hand.length > 0 && (canScrollLeft || canScrollRight) && (
            <span className="hidden sm:inline text-[10px] text-cyan-400/80">
              Mano: {hand.length} cartas · desliza para ver todas
            </span>
          )}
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

      {/* Hand Cards Row */}
      <div className="relative w-full min-h-[16.5rem] sm:min-h-[17.5rem] flex items-end pb-0.5">
        {hand.length === 0 ? (
          <div className="w-full text-center text-sm font-mono text-slate-500 py-12 italic">
            [Mano vacía - Pasa de turno o roba cartas]
          </div>
        ) : (
          <>
            <div
              ref={scrollerRef}
              role="list"
              aria-label={`Mano: ${hand.length} cartas`}
              className="flex flex-nowrap items-end justify-start gap-2 sm:gap-2.5 w-full overflow-x-auto overflow-y-hidden pt-4 pb-2 px-2 snap-x no-scrollbar"
              style={{ WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}
            >
              {hand.map((card, index) => {
                const playable = canPlayCard(card);
                const cost = getCardEffectiveCost(card);
                const live = cardPreviews?.[card.id];

                return (
                  <div
                    key={card.id}
                    role="listitem"
                    className={`shrink-0 snap-center first:ml-auto last:mr-auto transition-all duration-200 ${
                      armedId === card.id ? 'z-30' : 'hover:z-20'
                    }`}
                  >
                    <CardView
                      card={card}
                      isPlayable={playable}
                      effectiveCost={cost}
                      isArmed={armedId === card.id}
                      hotkey={index < 9 ? index + 1 : undefined}
                      predictedDamage={live?.predictedDamage ?? null}
                      predictedShield={live?.predictedShield ?? null}
                      triggersResonance={live?.triggersResonance ?? false}
                      isLethal={live?.isLethal ?? false}
                      onClick={() => onPlayCard(card.id)}
                      onHoverChange={hovering => onHoverCard?.(hovering ? card.id : null)}
                    />
                  </div>
                );
              })}
            </div>

            {/* Edge fades + arrows: only when there are cards out of view */}
            {canScrollLeft && (
              <>
                <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#06080e] to-transparent" />
                <button
                  type="button"
                  onClick={() => scrollBy(-SCROLL_STEP)}
                  aria-label="Ver cartas anteriores"
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-9 h-12 rounded-r-xl bg-slate-950/90 border border-cyan-500/50 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.35)] hover:bg-cyan-950 active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
            {canScrollRight && (
              <>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#06080e] to-transparent" />
                <button
                  type="button"
                  onClick={() => scrollBy(SCROLL_STEP)}
                  aria-label="Ver cartas siguientes"
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-9 h-12 rounded-l-xl bg-slate-950/90 border border-cyan-500/50 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.35)] hover:bg-cyan-950 active:scale-95"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
