import React from 'react';

const STEPS = [
  { at: 'intent', title: 'Lee al enemigo', text: 'Sobre su cabeza ves lo que hará cuando termines el turno. Aquí se decide si atacas o te cubres.' },
  { at: 'hand', title: 'Juega tus cartas', text: 'Arrastra un ataque hasta el enemigo. Las cartas de escudo se sueltan en cualquier punto del campo. También puedes tocar la carta y después el objetivo.' },
  { at: 'energy', title: 'Vigila la energía', text: 'Cada carta cuesta la cifra de su esquina. La energía vuelve completa en cada turno: gástala.' },
  { at: 'end', title: 'Termina el turno', text: 'El enemigo cumple su intención. Tu escudo se pierde al empezar el turno siguiente, así que cúbrete justo lo necesario.' }
];

/** First-combat walkthrough: four pointers on the real interface. */
export const Coach: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [step, setStep] = React.useState(0);
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  const s = STEPS[step];
  React.useLayoutEffect(() => {
    const read = () => setRect(document.querySelector(`[data-coach="${s.at}"]`)?.getBoundingClientRect() ?? null);
    read();
    const t = setInterval(read, 400);
    addEventListener('resize', read);
    return () => { clearInterval(t); removeEventListener('resize', read); };
  }, [s.at]);
  if (!rect) return null;
  const w = Math.min(330, innerWidth - 24);
  const above = rect.top > innerHeight * .45;
  const left = Math.min(innerWidth - w - 12, Math.max(12, rect.left + rect.width / 2 - w / 2));
  return (
    <div className="coach">
      <div className="coach-ring" style={{ left: rect.left - 8, top: rect.top - 8, width: rect.width + 16, height: rect.height + 16 }} />
      <div className="coach-box frame" role="dialog" aria-label={s.title} style={{ width: w, left, ...(above ? { bottom: innerHeight - rect.top + 20 } : { top: rect.bottom + 20 }) }}>
        <strong>{s.title}</strong>
        <p>{s.text}</p>
        <div><button className="link-btn" onClick={onDone}>Saltar</button><button className="btn" autoFocus onClick={() => (step + 1 < STEPS.length ? setStep(step + 1) : onDone())}>{step + 1 < STEPS.length ? 'Siguiente' : 'A combatir'}</button></div>
      </div>
    </div>
  );
};
