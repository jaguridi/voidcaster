import React from 'react';

interface Tip { title: string; body: string; x: number; y: number; below: boolean }

/**
 * One tooltip for the whole game. Any element opts in with
 * `data-tip="Título|Explicación"`; works with mouse hover, focus and touch.
 */
export const TipLayer: React.FC = () => {
  const [tip, setTip] = React.useState<Tip | null>(null);
  React.useEffect(() => {
    let timer = 0;
    let current: Element | null = null;
    const hide = () => { clearTimeout(timer); current = null; setTip(null); };
    const show = (el: Element) => {
      const [title, body = ''] = (el.getAttribute('data-tip') ?? '').split('|');
      if (!title) return;
      const r = el.getBoundingClientRect();
      const below = r.top < 130;
      setTip({ title, body, below, x: Math.min(innerWidth - 140, Math.max(140, r.left + r.width / 2)), y: below ? r.bottom + 9 : r.top - 9 });
    };
    const over = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-tip]') ?? null;
      if (el === current) return;
      clearTimeout(timer);
      if (!el) { if (current) hide(); return; }
      current = el;
      setTip(null);
      timer = window.setTimeout(() => show(el), e.pointerType === 'mouse' ? 260 : 0);
      if (e.pointerType !== 'mouse') window.setTimeout(() => { if (current === el) hide(); }, 3200);
    };
    const focus = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-tip]');
      if (el && (e.target as Element).matches(':focus-visible')) { current = el; show(el); }
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    window.addEventListener('blur', hide);
    return () => {
      hide();
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      window.removeEventListener('blur', hide);
    };
  }, []);
  if (!tip) return null;
  return (
    <div className={`tip ${tip.below ? 'below' : ''}`} role="tooltip" style={{ left: tip.x, top: tip.y }}>
      <strong>{tip.title}</strong>{tip.body && <span>{tip.body}</span>}
    </div>
  );
};
