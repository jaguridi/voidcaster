import type { Card, CyberwareImplant, Talent, Weapon } from '../../types/game';
import { RESONANCES, TAG_LABELS, cardTags, resonanceReadiness, type CardTag } from '../../data/resonances';

/** What the deck leans on, and whether each installed resonance has its pieces. */
export function BuildSummary({ deck, implants, weapon, talents }: { deck: Card[]; implants: CyberwareImplant[]; weapon?: Weapon; talents?: Talent[] }) {
  const counts = new Map<CardTag, number>();
  for (const card of deck) for (const tag of cardTags(card)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const curve = [0, 1, 2, 3].map(n => deck.filter(c => (n === 3 ? c.energyCost >= 3 : c.energyCost === n)).length);
  const top = Math.max(1, ...curve);
  const linked = RESONANCES.filter(r => implants.some(i => i.id === r.id));
  return (
    <section className="build" aria-label="Resumen del mazo">
      <div><h3>Coste de tus cartas</h3><div className="curve">{curve.map((n, i) => <span key={i}><i style={{ height: `${(n / top) * 100}%` }} /><b className="num">{n}</b><small>{i === 3 ? '3+' : i}</small></span>)}</div></div>
      <div><h3>En qué se apoya</h3><p className="build-tags">{[...counts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, n]) => <span key={t}>{TAG_LABELS[t]} <b className="num">{n}</b></span>)}</p></div>
      {linked.map(r => <div key={r.id}><h3>{r.name}</h3><p>{r.description}</p><p className="soft small">{resonanceReadiness(r, { deck, implants, weapon, talents })}</p></div>)}
    </section>
  );
}
