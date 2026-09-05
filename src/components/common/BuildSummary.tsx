
import { Card, CyberwareImplant, Weapon, Talent } from '../../types/game';
import { cardTags, TAG_LABELS, CardTag, RESONANCES, resonanceReadiness } from '../../data/resonances';

export function BuildSummary({ deck, implants, weapon, talents, compact = false }: { deck: Card[]; implants: CyberwareImplant[]; weapon?: Weapon; talents?: Talent[]; compact?: boolean }) {
  const counts: Partial<Record<CardTag, number>> = {};
  for (const card of deck) for (const tag of cardTags(card)) counts[tag] = (counts[tag] ?? 0) + 1;
  const connections = RESONANCES.filter(r => implants.some(i => i.id === r.id));
  return <section className="build-summary" aria-label="Sinergias de tu equipo">
    <div className="signal-label">Arquitectura neural · {deck.length} cartas</div>
    <div className="build-tags">{Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, compact ? 5 : 12).map(([tag, n]) =>
      <span key={tag}>{TAG_LABELS[tag as CardTag]} <b>{n}</b></span>)}</div>
    {connections.map(r => <div className="build-link" key={r.id}>
      <strong>{r.name}</strong><span>{r.buildTags.map(t => `${TAG_LABELS[t]} ${counts[t] ?? 0}`).join(' · ')}</span>
      {!compact && <><p>{r.description}</p><p>{resonanceReadiness(r, { deck, implants, weapon, talents })}</p></>}
    </div>)}
    {!compact && connections.length === 0 && <p className="muted-copy">En las profundidades de cada sector puedes aceptar un pacto. Busca conexiones entre estados, drones y el orden de tus cartas.</p>}
  </section>;
}
