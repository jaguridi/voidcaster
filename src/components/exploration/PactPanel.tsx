import React from 'react';
import { useGame } from '../../engine/GameContext';
import { EXPOSURE_COSTS, TAG_LABELS, analyzeResonance, resonanceReadiness } from '../../data/resonances';
import { implantArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { Scene } from '../common/Scene';

/** Optional bargain with the Void: one device in exchange for a permanent exposure level. */
export const PactPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { pactChoices, voidExposure, resolvePact, deck, selectedClass, talents, implants } = useGame();
  const loadout = { deck, weapon: selectedClass?.weapon, talents, implants };
  const next = Math.min(3, voidExposure + 1);
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className="pact screen" role="dialog" aria-modal="true" aria-label="Pacto opcional con el Vacío">
      <Scene name="pact" sector={3} shade="center" />
      <div className="pact-in">
        <h1>Algo ha aprendido a ofrecer</h1>
        <p className="prose">El receptor dibuja un circuito que no diseñó ningún ser humano. Puedes instalar uno de estos dispositivos. La señal sabrá cómo encontrarte.</p>
        <div className="pact-price"><b>El precio, para toda la incursión: contacto {voidExposure} → {next}</b><p>{EXPOSURE_COSTS[next]}</p></div>
        <div className="offers">{pactChoices.map((r, i) => {
          const ready = analyzeResonance(r, loadout).ready;
          return (
            <article key={r.id} className="offer void rise" style={{ '--i': i } as React.CSSProperties}>
              <div className="offer-art"><ArtImage sources={implantArt(r.id)} alt="" lazy={false} fallback={<LucideIcon name={r.icon} />} /></div>
              <h2>{r.name}</h2><p>{r.description}</p><blockquote>«{r.whisper}»</blockquote>
              <small className={ready ? 'ok' : ''}>{ready ? 'Tu mazo ya puede activarlo. ' : 'Aún te falta una pieza. '}{resonanceReadiness(r, loadout)} ({r.buildTags.map(t => TAG_LABELS[t]).join(', ')})</small>
              <button className="btn void" onClick={() => resolvePact(r.id)}>Instalar</button>
            </article>);
        })}</div>
        <div className="row center"><button className="btn-ghost" onClick={onClose}>Decidir más tarde</button><button className="btn-ghost" onClick={() => resolvePact(null)}>Rechazar y cortar la transmisión</button></div>
      </div>
    </div>
  );
};
