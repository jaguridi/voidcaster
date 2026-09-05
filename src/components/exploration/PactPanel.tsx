
import { useGame } from '../../engine/GameContext';
import { EXPOSURE_COSTS, TAG_LABELS, resonanceReadiness, analyzeResonance } from '../../data/resonances';

export function PactPanel() {
  const { pactChoices, voidExposure, resolvePact, deck, selectedClass, talents, implants } = useGame();
  const loadout = { deck, weapon: selectedClass?.weapon, talents, implants };
  if (!pactChoices.length) return null;
  return <section className="pact-panel" aria-label="Pacto opcional con el Vacío">
    <div className="signal-label">Transmisión sin origen · decisión opcional</div>
    <h2>Algo ha aprendido a ofrecer.</h2>
    <p>El receptor dibuja un circuito que no diseñó ningún ser humano. Puedes instalar uno de estos dispositivos. La señal sabrá cómo encontrarte.</p>
    <div className="pact-cost"><strong>Contacto {voidExposure} → {Math.min(3, voidExposure + 1)} · coste permanente de esta incursión</strong>
      <p>{EXPOSURE_COSTS[Math.min(3, voidExposure + 1)]}</p></div>
    <div className="pact-options">{pactChoices.map(r => <article key={r.id}>
      <div className="signal-label">{r.buildTags.map(t => TAG_LABELS[t]).join(' / ')}</div>
      <p className="pact-readiness">{analyzeResonance(r, loadout).ready ? 'Piezas presentes en tu equipo' : 'Proyecto de build · falta una pieza'}</p>
      <h3>{r.name}</h3><p>{r.description}</p><blockquote>«{r.whisper}»</blockquote>
      <small>{resonanceReadiness(r, loadout)}</small>
      <button className="signal-button" onClick={() => resolvePact(r.id)}>Instalar {r.name}</button>
    </article>)}</div>
    <p className="muted-copy">Las ofertas se conservan aunque cambies de equipo. Tener las piezas no garantiza robarlas juntas ni disponer de energía suficiente.</p>
    <button className="quiet-button" onClick={() => resolvePact(null)}>Cortar la transmisión · conservar contacto {voidExposure}</button>
  </section>;
}
