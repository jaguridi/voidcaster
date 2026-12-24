import React from 'react';
import { advanceGuide, enterGuide, type GuideStep, type GuideView } from '../../data/prologue';
import { npcArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';

interface Props {
  script: GuideStep[];
  view: GuideView;
  /** The dock speaks through the helmet, so its lessons carry its face. */
  voiced?: boolean;
  /** The script ran out. */
  onDone: () => void;
  /** The player asked for no more help. */
  onSkip: () => void;
}

interface Zone { l: number; t: number; r: number; b: number; /** How bad it is to hide it whole. */ cost: number }
interface Spot { left: number; top: number; width: number; compact: boolean }
const EDGE = 8, AIR = 14;

/** What the player needs in sight while a lesson waits for a move. */
function table(): Zone[] {
  const zones: Zone[] = [];
  const add = (selector: string, cost: number) => document.querySelectorAll(selector).forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.height) zones.push({ l: r.left, t: r.top, r: r.right, b: r.bottom, cost }); });
  add('.hand .hc[data-card] .card', 60); add('[data-coach="intent"]', 60); add('[data-coach="end"]', 60); add('[data-coach="energy"]', 40);
  add('[data-coach="hero"]', 18); add('.foe-plate', 18); add('.foe-fig', 8); add('.combat-bar > *', 8);
  const hand = document.querySelector('[data-coach="hand"]')?.getBoundingClientRect();
  if (hand) zones.push({ l: hand.left, t: hand.top - 70, r: hand.right, b: hand.top, cost: 10 }); // Where a raised card stands.
  return zones;
}

/**
 * Measures the lesson as it would be drawn and looks for the free place closest to its
 * subject, on any screen. Where nothing fits it goes narrower, then without the voice.
 */
function settle(el: HTMLElement, subject: DOMRect | null, widths: number[], act: boolean): Spot {
  const zones = act ? table() : [];
  if (subject) zones.push({ l: subject.left - AIR, t: subject.top - AIR, r: subject.right + AIR, b: subject.bottom + AIR, cost: 90 });
  const own = el.style.width, full = !el.classList.contains('compact');
  let best: Spot = { left: EDGE, top: EDGE, width: widths[0], compact: false }, least = Infinity;
  for (const compact of [false, true]) for (const [n, want] of widths.entries()) {
    const width = Math.min(want, innerWidth - EDGE * 2);
    el.style.width = `${width}px`; el.classList.toggle('compact', compact);
    const h = el.offsetHeight, maxX = innerWidth - width - EDGE, maxY = Math.max(EDGE, innerHeight - h - EDGE);
    const fixed = (compact ? 9 : 0) + n * 2 + (h > innerHeight - EDGE * 2 ? 200 : 0);
    for (let y = EDGE; ; y = Math.min(maxY, y + 12)) {
      for (let x = EDGE; ; x = Math.min(maxX, x + 12)) {
        let cost = fixed;
        for (const z of zones) {
          const w = Math.min(z.r, x + width) - Math.max(z.l, x), v = Math.min(z.b, y + h) - Math.max(z.t, y);
          if (w > 0 && v > 0) cost += z.cost * (.12 + w * v / ((z.r - z.l) * (z.b - z.t)));
        }
        if (subject) {
          const gapX = Math.max(0, subject.left - x - width, x - subject.right), gapY = Math.max(0, subject.top - y - h, y - subject.bottom);
          cost += Math.hypot(gapX, gapY) * .03 + Math.abs(x + width / 2 - subject.left - subject.width / 2) * .006;
        } else cost += Math.abs(x + width / 2 - innerWidth / 2) * .1 + Math.abs(y - innerHeight * .34) * .1;
        if (cost < least) { least = cost; best = { left: x, top: y, width, compact }; }
        if (x >= maxX) break;
      }
      if (y >= maxY) break;
    }
  }
  el.style.width = own; el.classList.toggle('compact', !full);
  return best;
}

/**
 * Pointers on the real interface. A lesson either explains (dims the screen and
 * waits for a button) or asks for a move (leaves the table free and moves on
 * when the player does it).
 */
export const Coach: React.FC<Props> = ({ script, view, voiced, onDone, onSkip }) => {
  const [pos, setPos] = React.useState(() => enterGuide(script, 0, view));
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  const latest = React.useRef(view);
  latest.current = view;
  React.useEffect(() => { setPos(p => advanceGuide(script, p, latest.current)); }, [script, view.state]);

  const over = pos.index >= script.length;
  React.useEffect(() => { if (over) onDone(); }, [over, onDone]);

  const step = pos.from ? script[pos.index] : undefined;
  const shown = !!step && view.state.isPlayerTurn && !view.state.isCombatOver;
  const at = step ? (typeof step.at === 'function' ? step.at(view) : step.at) : '';
  React.useLayoutEffect(() => {
    if (!shown) { setRect(null); return; }
    const read = () => setRect(document.querySelector(at.startsWith('[') ? at : `[data-coach="${at}"]`)?.getBoundingClientRect() ?? null);
    read();
    const t = setInterval(read, 250);
    addEventListener('resize', read);
    return () => { clearInterval(t); removeEventListener('resize', read); };
  }, [at, shown]);

  const say = (x: string | ((v: GuideView) => string)) => (typeof x === 'function' ? x(view) : x);
  const text = step ? say(step.text) : '';
  const el = React.useRef<HTMLDivElement>(null);
  const [spot, setSpot] = React.useState<Spot | null>(null);
  const key = shown && step ? [step.id, text, innerWidth, innerHeight, ...(rect ? [rect.left, rect.top, rect.width, rect.height].map(Math.round) : [])].join('|') : '';
  React.useLayoutEffect(() => {
    if (key && el.current) setSpot(settle(el.current, rect, step?.goal ? [340, 280, 230, 208] : [...(innerHeight < 480 ? [460] : []), voiced ? 400 : 340, 330, 270], !!step?.goal));
    // The key holds everything that moves the lesson; the rectangle is a new object at every reading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!shown || !step) return null;
  const last = script.slice(pos.index + 1).every(s => s.turn < step.turn);
  const skip = <button className="link-btn" onClick={onSkip}>Sin ayuda</button>;
  return (
    <div className={`coach ${step.goal ? 'act' : 'read'}`}>
      {rect && <div className="coach-ring" style={{ left: rect.left - 8, top: rect.top - 8, width: rect.width + 16, height: rect.height + 16 }} />}
      <div className={`coach-box frame ${spot?.compact ? 'compact' : ''}`} key={step.id} ref={el} role="dialog" aria-label={say(step.title)} style={spot ? { left: spot.left, top: spot.top, width: spot.width } : { visibility: 'hidden' }}>
        {voiced && <ArtImage sources={npcArt('dock_control')} alt="" lazy={false} className="coach-face" />}
        {step.voice && <q className="coach-voice">{step.voice}</q>}
        <div className="coach-head"><strong>{say(step.title)}</strong>{step.goal && skip}</div>
        <p aria-live="polite">{text}</p>
        {!step.goal && <div className="coach-foot">
          {skip}
          <button className="btn" autoFocus onClick={() => setPos(enterGuide(script, pos.index + 1, view))}>{last ? 'A combatir' : 'Siguiente'}</button>
        </div>}
      </div>
    </div>
  );
};
