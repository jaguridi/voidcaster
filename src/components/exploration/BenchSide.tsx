import React from 'react';

/**
 * What will happen to the chosen card. Beside the deck on wide screens; above it
 * on narrow ones, where choosing a card further down brings this back into view.
 */
export const BenchSide: React.FC<React.PropsWithChildren<{ picked?: string | null }>> = ({ picked, children }) => {
  const el = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const top = el.current?.getBoundingClientRect().top ?? 0;
    if (picked && (top < 0 || top > innerHeight * .6)) el.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [picked]);
  return <aside className="bench-side frame" ref={el}>{children}</aside>;
};
