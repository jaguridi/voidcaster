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

const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();

/**
 * Where a lesson can stand while the player acts: clear of the hand, the plans,
 * the health bars and, side by side with the enemies, of the enemies themselves.
 */
function freeSpot(w: number, low: boolean): React.CSSProperties | null {
  const me = box('[data-coach="hero"]'), foe = box('[data-coach="name"]'), plan = box('[data-coach="intent"]');
  if (!me || !foe) return null;
  if (me.top > foe.bottom) return !low ? null : { left: (innerWidth - w) / 2, top: (plan?.bottom ?? 110) + 12 };
  return { left: Math.max(12, foe.left - w - 14), bottom: innerHeight - me.top + 14 };
}

/** A phone on its side has no room above or below: explanations go beside their subject. */
function besides(rect: DOMRect, w: number): React.CSSProperties {
  const x = rect.left + rect.width / 2 < innerWidth / 2 ? rect.right + 32 : rect.left - w - 32;
  return { left: Math.min(innerWidth - w - 12, Math.max(12, x)), top: 12 };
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

  if (!shown || !step) return null;
  const say = (x: string | ((v: GuideView) => string)) => (typeof x === 'function' ? x(view) : x);
  const w = Math.min(voiced && !step.goal ? 400 : 340, innerWidth - 24);
  const above = !!rect && rect.top > innerHeight * .45;
  const left = rect ? Math.min(innerWidth - w - 12, Math.max(12, rect.left + rect.width / 2 - w / 2)) : (innerWidth - w) / 2;
  const place = !rect ? { top: '34%' } : above ? { bottom: innerHeight - rect.top + 18 } : { top: Math.min(rect.bottom + 18, innerHeight - 250) };
  const spot = (step.goal ? freeSpot(w, above) : rect && innerHeight < 480 && besides(rect, w)) || { left, ...place };
  const last = script.slice(pos.index + 1).every(s => s.turn < step.turn);
  const skip = <button className="link-btn" onClick={onSkip}>Sin ayuda</button>;
  return (
    <div className={`coach ${step.goal ? 'act' : 'read'}`}>
      {rect && <div className="coach-ring" style={{ left: rect.left - 8, top: rect.top - 8, width: rect.width + 16, height: rect.height + 16 }} />}
      <div className="coach-box frame" key={step.id} role="dialog" aria-label={say(step.title)} style={{ width: w, ...spot }}>
        {voiced && <ArtImage sources={npcArt('dock_control')} alt="" lazy={false} className="coach-face" />}
        {step.voice && <q className="coach-voice">{step.voice}</q>}
        <div className="coach-head"><strong>{say(step.title)}</strong>{step.goal && skip}</div>
        <p aria-live="polite">{say(step.text)}</p>
        {!step.goal && <div className="coach-foot">
          {skip}
          <button className="btn" autoFocus onClick={() => setPos(enterGuide(script, pos.index + 1, view))}>{last ? 'A combatir' : 'Siguiente'}</button>
        </div>}
      </div>
    </div>
  );
};
