import React from 'react';
import { X } from 'lucide-react';

/** Dialog over the game: backdrop, title bar, Escape, click outside, focus return. */
export const Sheet: React.FC<{ title: string; onClose: () => void; narrow?: boolean; aside?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, onClose, narrow, aside, children, className = '' }) => {
  const close = React.useRef(onClose);
  close.current = onClose;
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close.current(); } };
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('keydown', key, true); back?.focus?.(); };
  }, []);
  return (
    <div className="veil" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`sheet frame ${narrow ? 'narrow' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header className="sheet-head"><h2>{title}</h2>{aside}<button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X /></button></header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
};
