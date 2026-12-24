import React from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
  /** Looking through the hand lets go of the chosen card. */
  onRelease: () => void;
  onFocusCard: (cardId: string | null) => void;
  /** Enemy under the pointer while aiming. */
  onAim: (targetId: string | null) => void;
  onDragState: (cardId: string | null) => void;
}

interface Leaving { card: Card; x: number; y: number; a: number; played: boolean; key: string }
const DRAG_PX = 9;
/** Room left at an edge that has more cards beyond it, so the next one peeks out. */
const PEEK_PX = 24;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

const foeAt = (x: number, y: number): string | null =>
  document.elementsFromPoint(x, y).map(el => el.closest('[data-foe]')).find(Boolean)?.getAttribute('data-foe') ?? null;

/**
 * The hand. Cards never cover each other: they shrink while they stay legible as
 * a set and, past that, become a strip that slides under the finger, the wheel
 * or the edge buttons. The card being looked at always comes forward whole.
 */
export const HandView: React.FC<Props> = ({ hand, armedId, live, interactive, canPlay, costOf, onTap, onDrop, onRefuse, onRelease, onFocusCard, onAim, onDragState }) => {
  const box = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ w: 900, card: 172, big: 205, touch: false });
  const [hot, setHot] = React.useState<string | null>(null);
  const [drag, setDrag] = React.useState<{ id: string; aim: boolean } | null>(null);
  const [leaving, setLeaving] = React.useState<Leaving[]>([]);
  const [shift, setShift] = React.useState(0);
  const [sliding, setSliding] = React.useState(false);
  const arrow = React.useRef<SVGSVGElement>(null);
  const dragEl = React.useRef<HTMLDivElement | null>(null);
  const suppressClick = React.useRef(false);
  const held = React.useRef<string | null>(null);
  const tappedAt = React.useRef(-1e4);

  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const card = parseFloat(getComputedStyle(el).getPropertyValue('--hand-card')) || 172;
      // Wide enough to read at arm's length, never taller than the space above the table edge.
      const big = Math.max(card * 1.18, Math.min(204, innerWidth * .5, Math.max(162, (innerHeight - 40) * .62 / 1.42)));
      setSize({ w: el.clientWidth, card, big, touch: matchMedia('(pointer: coarse)').matches });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    addEventListener('resize', measure);
    return () => { ro.disconnect(); removeEventListener('resize', measure); };
  }, []);

  const n = hand.length;
  // A mouse reads by pointing, so resting cards may get smaller there than under a finger.
  const least = size.touch ? Math.min(size.card * .84, 118) : size.card * .5;
  const width = clamp(size.w / (n + .16), least, size.card);
  const spacing = width * 1.02;
  const span = (n - 1) * spacing + width;
  const slack = Math.max(0, (span - size.w) / 2);
  const strip = slack > 2;
  const at = strip ? clamp(shift, -slack, slack) : 0;
  const pose = (i: number, count = n) => {
    const k = i - (count - 1) / 2;
    if (strip) return { x: k * spacing + at, a: 0, y: 0 };
    return { x: k * spacing, a: k * Math.min(2.2, 9 / Math.max(1, count)), y: k * k * Math.min(1.5, 8 / Math.max(1, count)) };
  };
  /** Left edge of a card inside the hand, for a given shift. */
  const leftOf = (i: number, by = at) => size.w / 2 + (i - (n - 1) / 2) * spacing - width / 2 + by;
  /** Rest with a whole card at the left edge (or the last one at the right). */
  const settle = (to: number) => {
    const stops = hand.map((_, i) => clamp(to - leftOf(i, to) + (i ? PEEK_PX : 0), -slack, slack));
    setShift(stops.reduce((best, s) => (Math.abs(s - to) < Math.abs(best - to) ? s : best), stops[0] ?? 0));
  };
  const before = strip ? hand.filter((_, i) => leftOf(i) < -width * .3).length : 0;
  const after = strip ? hand.filter((_, i) => leftOf(i) + width > size.w + width * .3).length : 0;
  const page = (way: number) => { if (suppressClick.current) return; onRelease(); settle(clamp(at + way * Math.max(spacing, size.w - spacing), -slack, slack)); };

  // A new hand starts from its first card; drawing or playing one keeps the rest in place.
  const ids = hand.map(c => c.id).join(), last = React.useRef({ ids: '', slack: 0 });
  React.useLayoutEffect(() => {
    const was = last.current;
    last.current = { ids, slack };
    if (was.ids === ids && was.slack === slack) return;
    const same = was.ids.split(',').some(id => id && ids.includes(id));
    setShift(v => (same ? clamp(v + slack - was.slack, -slack, slack) : slack));
  }, [ids, slack]);
  // A card chosen with the keyboard slides into view.
  const wanted = armedId ?? hot;
  React.useEffect(() => {
    const i = hand.findIndex(c => c.id === wanted);
    if (!strip || i < 0 || sliding || drag) return;
    const l = leftOf(i);
    if (l < 0) setShift(clamp(at - l + (i ? PEEK_PX : 0), -slack, slack));
    else if (l + width > size.w) setShift(clamp(at - (l + width - size.w) - (i < n - 1 ? PEEK_PX : 0), -slack, slack));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, strip]);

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
  const tapRef = React.useRef<(card: Card) => void>(() => {});
  /** The card whose place in the row is under this point, whatever is raised over it. */
  const cardUnder = (clientX: number): Card | undefined => {
    const x = clientX - (box.current?.getBoundingClientRect().left ?? 0);
    return hand[clamp(Math.floor((x - leftOf(0)) / spacing), 0, n - 1)];
  };
  // A card kept forward by a tap goes back when anything else is touched.
  React.useEffect(() => {
    if (!hot) return;
    const away = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest?.('.hc')) focus(null); };
    addEventListener('pointerdown', away);
    return () => removeEventListener('pointerdown', away);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hot]);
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

  /**
   * One finger, three meanings. Sideways looks through the hand: the strip slides
   * or, when every card fits, the one under the finger comes forward. Any other
   * way picks the card up. Leaving the hand upwards always means playing.
   */
  const begin = (pressed: Card, e: React.PointerEvent<HTMLDivElement>, onlySlide = false) => {
    if (e.button > 0) return;
    const finger = e.pointerType !== 'mouse', startX = e.clientX, startY = e.clientY, pointer = e.pointerId, startShift = at;
    const elOf = (c: Card) => box.current?.querySelector<HTMLDivElement>(`[data-card="${CSS.escape(c.id)}"]`) ?? null;
    let card = pressed, mode: 'press' | 'slide' | 'look' | 'carry' | 'refused' = 'press', aimed: string | null = null, aim = card.target === 'ENEMY';
    let lastX = startX, lastAt = performance.now(), speed = 0;
    suppressClick.current = false;
    held.current = hot;
    const peek = finger && !onlySlide ? window.setTimeout(() => focus(card.id), 110) : 0;
    const top = () => box.current?.getBoundingClientRect().top ?? innerHeight;
    const pickUp = () => {
      setSliding(false);
      aim = card.target === 'ENEMY';
      dragEl.current = elOf(card);
      focus(card.id);
      if (!interactive || !canPlay(card)) { mode = 'refused'; onRefuse(card.id); return; }
      mode = 'carry';
      setDrag({ id: card.id, aim }); onDragState(card.id);
    };
    const done = () => {
      clearTimeout(peek);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel);
      if (dragEl.current) dragEl.current.style.translate = '';
      dragEl.current = null;
      if (arrow.current) arrow.current.style.opacity = '0';
      setDrag(null); setSliding(false); onDragState(null); onAim(null);
      if (finger) focus(null);
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      const dx = ev.clientX - startX, dy = ev.clientY - startY, far = Math.hypot(dx, dy);
      if (mode === 'press') {
        if (far < DRAG_PX) return;
        clearTimeout(peek);
        suppressClick.current = true;
        const flat = Math.abs(dx) / Math.max(1, Math.abs(dy));
        if (strip && (flat > 1.4 || onlySlide)) { mode = 'slide'; setSliding(true); focus(null); onRelease(); }
        else if (finger && !strip && flat > 2.4) { mode = 'look'; onRelease(); }
        else pickUp();
      }
      if (!onlySlide && (mode === 'slide' || mode === 'look') && ev.clientY < top() - 14) { if (mode === 'slide') settle(startShift); pickUp(); }
      if (mode === 'slide') {
        const now = performance.now();
        speed = (ev.clientX - lastX) / Math.max(1, now - lastAt); lastX = ev.clientX; lastAt = now;
        const to = startShift + dx, over = to - clamp(to, -slack, slack);
        setShift(clamp(to, -slack, slack)); // The strip stops at its ends…
        box.current?.style.setProperty('--pull', `${(over * .25).toFixed(1)}px`); // …with a little give.
        return;
      }
      if (mode === 'look') { const c = cardUnder(ev.clientX); if (c) { card = c; focus(c.id); } return; }
      const el = dragEl.current;
      if (!el) return;
      if (mode === 'carry' && aim) {
        const foe = foeAt(ev.clientX, ev.clientY);
        if (foe !== aimed) { aimed = foe; onAim(foe); }
        el.style.translate = `${dx * Math.min(1, 34 / far)}px ${dy * Math.min(1, 34 / far)}px`;
        const r = el.getBoundingClientRect();
        drawArrow(r.left + r.width / 2, r.top + 30, ev.clientX, ev.clientY, !!foe);
      } else {
        // A card that cannot be played still moves, but pulls back.
        const give = mode === 'refused' ? Math.min(1, 40 / Math.max(1, far)) : 1;
        el.style.translate = `${dx * give}px ${dy * give}px`;
      }
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      const was = mode, target = aim ? foeAt(ev.clientX, ev.clientY) : null;
      const valid = aim ? !!target : ev.clientY < top() - 6 && startY - ev.clientY > 40;
      if (was === 'slide') { box.current?.style.setProperty('--pull', '0px'); settle(clamp(startShift + ev.clientX - startX + (performance.now() - lastAt < 60 ? clamp(speed * 120, -spacing, spacing) : 0), -slack, slack)); }
      done();
      // Browsers may drop the click of a tap that follows a swipe, so a finger acts when it lifts.
      if (was === 'press' && finger && !onlySlide && !document.querySelector('.inspector')) { tapRef.current(card); tappedAt.current = performance.now(); }
      if (was === 'carry' && valid) onDrop(card.id, target ?? undefined);
      if (was === 'look') focus(card.id); // Stays forward to be read; the next tap plays or releases it.
      setTimeout(() => { suppressClick.current = false; }, 0);
    };
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === pointer) { box.current?.style.setProperty('--pull', '0px'); done(); } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  };

  const click = (card: Card) => {
    if (suppressClick.current || performance.now() - tappedAt.current < 600) return;
    tap(card);
  };
  const tap = (card: Card) => {
    if (canPlay(card) && interactive) { onTap(card.id); return; }
    // It cannot be played, but it can always be read.
    if (size.touch) focus(held.current === card.id ? null : card.id);
    onRefuse(card.id);
  };

  tapRef.current = tap;

  const hotIndex = hand.findIndex(c => c.id === (drag?.id ?? hot ?? armedId));
  const limit = Math.max(0, (size.w - size.big) / 2);

  return (
    <>
      <div className={`hand ${drag ? 'dragging' : ''} ${sliding ? 'sliding' : ''} ${strip ? 'strip' : ''}`} ref={box} data-coach="hand" style={{ '--hc': `${width.toFixed(1)}px`, '--big': (size.big / width).toFixed(3) } as React.CSSProperties}
        onPointerDown={e => { if (strip && !(e.target as HTMLElement).closest('.hc')) begin(hand[0], e, true); }}
        onPointerMove={e => { if (e.pointerType !== 'mouse' || drag || sliding || e.buttons || !(e.target as HTMLElement).closest('.hc')) return; const c = cardUnder(e.clientX); if (c && c.id !== hot) focus(c.id); }}
        onPointerLeave={e => { if (e.pointerType === 'mouse' && !drag) focus(null); }}
        onWheel={e => { if (strip) { focus(null); onRelease(); setShift(clamp(at - (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY), -slack, slack)); } }}>
        {hand.map((card, i) => {
          const p = pose(i);
          const playable = canPlay(card);
          const raised = hot === card.id || armedId === card.id || drag?.id === card.id;
          // Neighbours step aside so the raised card hides as little as possible.
          const push = !strip && hotIndex >= 0 && hotIndex !== i ? Math.sign(i - hotIndex) * (size.big - width) * .3 / Math.abs(i - hotIndex) : 0;
          return (
            <div key={card.id} data-card={card.id} className={`hc ${raised ? 'up' : ''} ${drag?.id === card.id && !drag.aim ? 'carried' : ''}`}
              style={{ '--x': `${(raised ? clamp(p.x, -limit, limit) : p.x + push).toFixed(1)}px`, '--y': `${p.y.toFixed(1)}px`, '--a': `${p.a.toFixed(2)}deg`, '--n': i, zIndex: raised ? 40 : i + 1 } as React.CSSProperties}
              onPointerDown={e => begin(card, e)}
              onFocus={e => { if ((e.target as HTMLElement).matches(':focus-visible')) focus(card.id); }}
              onBlur={() => { if (!drag && !size.touch) focus(null); }}>
              <CardView card={card} effectiveCost={costOf(card)} isPlayable={playable && interactive} dimmed={!playable} selected={armedId === card.id} hotkey={i + 1}
                {...live[card.id]} onClick={() => click(card)} />
            </div>
          );
        })}
        {leaving.map(l => (
          <div key={l.key} className={`hc leaving ${l.played ? 'played' : 'tossed'}`} aria-hidden="true" style={{ '--x': `${l.x}px`, '--y': `${l.y}px`, '--a': `${l.a}deg` } as React.CSSProperties}>
            <CardView card={l.card} inspectable={false} />
          </div>
        ))}
        {before > 0 && <button className="hand-more left" onClick={() => page(1)} aria-label={`Ver ${before} ${before === 1 ? 'carta' : 'cartas'} a la izquierda`}><ChevronLeft />{before}</button>}
        {after > 0 && <button className="hand-more right" onClick={() => page(-1)} aria-label={`Ver ${after} ${after === 1 ? 'carta' : 'cartas'} a la derecha`}>{after}<ChevronRight /></button>}
      </div>
      {createPortal(
        <svg className="aim" ref={arrow} aria-hidden="true">
          <path className="line under" /><path className="line" /><path className="tip-head" d="M14,0 L-14,-13 L-7,0 L-14,13 Z" />
        </svg>, document.body)}
    </>
  );
};
