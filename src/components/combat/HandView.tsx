import React from 'react';
import { createPortal } from 'react-dom';
import type { Card } from '../../types/game';
import { CardView } from './CardView';

export interface HandCardLivePreview { predictedDamage: number | null; predictedShield: number | null; triggersResonance: boolean; isLethal: boolean }

interface Props {
  hand: Card[];
  armedId: string | null;
  live: Record<string, HandCardLivePreview>;
  interactive: boolean;
  canPlay: (card: Card) => boolean;
  costOf: (card: Card) => number;
  onTap: (cardId: string) => void;
  /** Card released over a valid spot; targetId only for single-target cards. */
  onDrop: (cardId: string, targetId?: string) => void;
  onRefuse: (cardId: string) => void;
  onFocusCard: (cardId: string | null) => void;
  /** Enemy under the pointer while aiming. */
  onAim: (targetId: string | null) => void;
  onDragState: (cardId: string | null) => void;
}

interface Leaving { card: Card; x: number; y: number; a: number; played: boolean; key: string }
const DRAG_PX = 9;

const foeAt = (x: number, y: number): string | null =>
  document.elementsFromPoint(x, y).map(el => el.closest('[data-foe]')).find(Boolean)?.getAttribute('data-foe') ?? null;

/** Fanned hand. Every card is always fully on screen; a pointed card rises and straightens. */
export const HandView: React.FC<Props> = ({ hand, armedId, live, interactive, canPlay, costOf, onTap, onDrop, onRefuse, onFocusCard, onAim, onDragState }) => {
  const box = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ w: 900, card: 172 });
  const [hot, setHot] = React.useState<string | null>(null);
  const [drag, setDrag] = React.useState<{ id: string; aim: boolean } | null>(null);
  const [leaving, setLeaving] = React.useState<Leaving[]>([]);
  const arrow = React.useRef<SVGSVGElement>(null);
  const dragEl = React.useRef<HTMLDivElement | null>(null);
  const suppressClick = React.useRef(false);

  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, card: parseFloat(getComputedStyle(el).getPropertyValue('--hand-card')) || 172 });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    addEventListener('resize', measure);
    return () => { ro.disconnect(); removeEventListener('resize', measure); };
  }, []);

  const n = hand.length;
  // Cards shrink a little when that is enough to keep every one uncovered;
  // past that they overlap at full size, with cost and values on the visible side.
  const uncovered = size.w / (n + .16);
  const width = uncovered >= size.card * .8 ? Math.min(size.card, uncovered) : size.card;
  const edge = Math.max(0, (size.w - width * 1.1) / 2);
  const spacing = n > 1 ? Math.min(width * .985, (size.w - width * 1.16) / (n - 1)) : 0;
  const pose = (i: number, count = n) => {
    const k = i - (count - 1) / 2;
    const tilt = Math.min(3.2, 17 / Math.max(1, count));
    return { x: k * spacing, a: k * tilt, y: k * k * Math.min(2.6, 16 / Math.max(1, count)) };
  };

  // Cards that left the hand: one card means it was played, several mean discarded.
  const previous = React.useRef<Card[]>(hand);
  React.useLayoutEffect(() => {
    const before = previous.current;
    previous.current = hand;
    const gone = before.filter(c => !hand.some(h => h.id === c.id));
    if (!gone.length) return;
    const played = gone.length === 1 && interactive;
    const items = gone.map(card => ({ card, played, key: `${card.id}-${performance.now()}`, ...pose(before.indexOf(card), before.length) }));
    setLeaving(l => [...l, ...items]);
    setTimeout(() => setLeaving(l => l.filter(x => !items.includes(x))), 460);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand]);

  const focus = (id: string | null) => { setHot(id); onFocusCard(id); };
  const drawArrow = React.useCallback((fromX: number, fromY: number, x: number, y: number, locked: boolean) => {
    const svg = arrow.current;
    if (!svg) return;
    const cx = fromX + (x - fromX) * .18, cy = Math.min(fromY, y) - Math.abs(x - fromX) * .12 - 50;
    svg.querySelectorAll('path.line').forEach(p => p.setAttribute('d', `M${fromX},${fromY} Q${cx},${cy} ${x},${y}`));
    const angle = Math.atan2(y - cy, x - cx) * 180 / Math.PI;
    svg.querySelector('.tip-head')?.setAttribute('transform', `translate(${x},${y}) rotate(${angle})`);
    svg.classList.toggle('locked', locked);
    svg.style.opacity = '1';
  }, []);

  // While a single-target card is armed, the arrow follows the mouse.
  React.useEffect(() => {
    const card = hand.find(c => c.id === armedId);
    if (!card || card.target !== 'ENEMY' || drag) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = box.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(card.id)}"]`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      drawArrow(r.left + r.width / 2, r.top + 30, e.clientX, e.clientY, !!foeAt(e.clientX, e.clientY));
    };
    addEventListener('pointermove', move);
    return () => { removeEventListener('pointermove', move); if (arrow.current) arrow.current.style.opacity = '0'; };
  }, [armedId, drag, drawArrow, hand]);

  const begin = (card: Card, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0 || !interactive) return;
    const el = e.currentTarget, startX = e.clientX, startY = e.clientY, pointer = e.pointerId;
    suppressClick.current = false;
    if (e.pointerType !== 'mouse') focus(card.id);
    let dragging = false, aimed: string | null = null;
    const aim = card.target === 'ENEMY';
    const done = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel);
      if (dragEl.current) dragEl.current.style.translate = '';
      dragEl.current = null;
      if (arrow.current) arrow.current.style.opacity = '0';
      setDrag(null); onDragState(null); onAim(null);
      if (e.pointerType !== 'mouse') focus(null);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < DRAG_PX) return;
        dragging = true;
        suppressClick.current = true;
        if (!canPlay(card)) { onRefuse(card.id); done(); return; }
        dragEl.current = el;
        setDrag({ id: card.id, aim }); onDragState(card.id); focus(card.id);
      }
      if (aim) {
        const foe = foeAt(ev.clientX, ev.clientY);
        if (foe !== aimed) { aimed = foe; onAim(foe); }
        const r = el.getBoundingClientRect();
        drawArrow(r.left + r.width / 2, r.top + 30, ev.clientX, ev.clientY, !!foe);
      } else el.style.translate = `${ev.clientX - startX}px ${ev.clientY - startY}px`;
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      const wasDragging = dragging;
      const top = box.current?.getBoundingClientRect().top ?? innerHeight;
      const target = aim ? foeAt(ev.clientX, ev.clientY) : null;
      const valid = aim ? !!target : ev.clientY < top - 6 && startY - ev.clientY > 40;
      done();
      if (wasDragging && valid) onDrop(card.id, target ?? undefined);
      setTimeout(() => { suppressClick.current = false; }, 0);
    };
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === pointer) done(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  };

  return (
    <>
      <div className={`hand ${drag ? 'dragging' : ''}`} ref={box} data-coach="hand" style={{ '--hc': `${width.toFixed(1)}px` } as React.CSSProperties}>
        {hand.map((card, i) => {
          const p = pose(i);
          const playable = canPlay(card);
          const raised = hot === card.id || armedId === card.id || drag?.id === card.id;
          // Neighbours open a gap so the raised card never hides what is next to it.
          const hotIndex = hand.findIndex(c => c.id === (drag?.id ?? hot ?? armedId));
          const push = hotIndex >= 0 && hotIndex !== i ? Math.sign(i - hotIndex) * Math.max(0, width * .62 - spacing * .5) / Math.max(1, Math.abs(i - hotIndex)) : 0;
          return (
            <div key={card.id} data-card={card.id} className={`hc ${raised ? 'up' : ''} ${drag?.id === card.id && !drag.aim ? 'carried' : ''}`}
              style={{ '--x': `${Math.max(-edge, Math.min(edge, p.x + push)).toFixed(1)}px`, '--y': `${p.y.toFixed(1)}px`, '--a': `${p.a.toFixed(2)}deg`, '--n': i, zIndex: raised ? 40 : i + 1 } as React.CSSProperties}
              onPointerEnter={e => { if (e.pointerType === 'mouse' && !drag) focus(card.id); }}
              onPointerLeave={e => { if (e.pointerType === 'mouse' && !drag) focus(null); }}
              onPointerDown={e => begin(card, e)}
              onFocus={e => { if ((e.target as HTMLElement).matches(':focus-visible')) focus(card.id); }}
              onBlur={() => { if (!drag) focus(null); }}>
              <CardView card={card} effectiveCost={costOf(card)} isPlayable={playable && interactive} dimmed={!playable} selected={armedId === card.id} hotkey={i + 1}
                {...live[card.id]}
                onClick={() => { if (suppressClick.current) return; if (playable && interactive) onTap(card.id); else onRefuse(card.id); }} />
            </div>
          );
        })}
        {leaving.map(l => (
          <div key={l.key} className={`hc leaving ${l.played ? 'played' : 'tossed'}`} aria-hidden="true" style={{ '--x': `${l.x}px`, '--y': `${l.y}px`, '--a': `${l.a}deg` } as React.CSSProperties}>
            <CardView card={l.card} inspectable={false} />
          </div>
        ))}
      </div>
      {createPortal(
        <svg className="aim" ref={arrow} aria-hidden="true">
          <path className="line under" /><path className="line" /><path className="tip-head" d="M14,0 L-14,-13 L-7,0 L-14,13 Z" />
        </svg>, document.body)}
    </>
  );
};
