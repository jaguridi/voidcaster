import React from 'react';
import { Gem } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { nextPurchase } from '../../data/metaUpgrades';

/** What this run leaves for the next ones, and what it already pays for. */
export const ShardTally: React.FC = () => {
  const { lastShards: r, metaState } = useGame();
  if (!r) return null;
  const rows: Array<[string, number]> = ([['Por intentarlo', r.base], ['Por lo profundo', r.depth], ['Por los enemigos', r.kills], ['Por los sectores', r.sectors], ['Por la victoria', r.victory]] as Array<[string, number]>).filter(([, n]) => n > 0);
  const next = nextPurchase(metaState.upgrades);
  return (
    <section className="tally" aria-label="Esquirlas de esta incursión">
      <h2 className="num"><Gem />+{r.total} esquirlas</h2>
      <dl>{rows.map(([k, n]) => <div key={k}><dt>{k}</dt><dd className="num">+{n}</dd></div>)}
        {r.multiplier !== 1 && <div><dt>Dificultad y rescate</dt><dd className="num">×{r.multiplier.toLocaleString('es', { maximumFractionDigits: 2 })}</dd></div>}</dl>
      <p className="soft">Tienes {metaState.voidShards}. {!next ? 'El laboratorio está completo.' : next.cost <= metaState.voidShards ? 'Alcanza para mejorar el laboratorio.' : `Te faltan ${next.cost - metaState.voidShards} para la próxima mejora.`}</p>
    </section>
  );
};
