import React from 'react';
import { ENEMY_DATABASE } from '../../data/enemies';
import { CARD_DATABASE } from '../../data/cards';
import { GLOSSARY } from '../../data/glossary';
import { EXPANSION_SECTORS, PROLOGUE_SECTOR, SECTORS, sectorPlace } from '../../data/sectors';
import { standardHealth } from '../../data/hostility';
import { storyOfSector } from '../../data/stories';
import { ENERGY_LABEL } from '../../data/labels';
import type { Card, EnergyType } from '../../types/game';
import { ENEMY_VARIANT, metEnemies } from '../../engine/codex';
import { enemyArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';
import { Sheet } from '../common/Sheet';
import { CardView } from '../combat/CardView';

/** Bestiary, card library and rules reference. Unmet enemies stay as silhouettes. */
export const Codex: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = React.useState<'enemies' | 'cards' | 'terms'>('enemies');
  const [energy, setEnergy] = React.useState<EnergyType>('KINETIC');
  const seen = React.useMemo(() => new Set(metEnemies()), []);
  const enemies = Object.values(ENEMY_DATABASE).filter(e => !ENEMY_VARIANT.test(e.id));
  const cards = Object.values(CARD_DATABASE).filter(c => c.energyType === energy);
  const known = enemies.filter(e => seen.has(e.id)).length;
  return (
    <Sheet title="Códice" onClose={onClose} className="codex">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'enemies'} onClick={() => setTab('enemies')}>Enemigos {known}/{enemies.length}</button>
        <button role="tab" aria-selected={tab === 'cards'} onClick={() => setTab('cards')}>Cartas</button>
        <button role="tab" aria-selected={tab === 'terms'} onClick={() => setTab('terms')}>Reglas y estados</button>
      </div>
      {tab === 'enemies' && [PROLOGUE_SECTOR, ...SECTORS, ...EXPANSION_SECTORS].map(s => (
        <section key={s.id}><h3>{storyOfSector(s.id).expansion && `${storyOfSector(s.id).name}: `}{sectorPlace(s.id)}</h3>
          <div className="bestiary">{enemies.filter(e => e.sectorTier === s.id).map(e => {
            const met = seen.has(e.id);
            return <article key={e.id} className={met ? '' : 'unknown'}><div><ArtImage sources={enemyArt(e.id)} alt="" /></div>
              <b>{met ? e.name : 'Sin identificar'}</b><small>{met ? `${standardHealth(e)} HP${e.isBoss ? ', jefe' : e.isElite ? ', élite' : ''}` : 'Aún no lo has visto'}</small></article>;
          })}</div></section>
      ))}
      {tab === 'cards' && <>
        <div className="tabs sub">{(Object.keys(ENERGY_LABEL) as EnergyType[]).map(e => <button key={e} aria-pressed={energy === e} onClick={() => setEnergy(e)}>{ENERGY_LABEL[e]}</button>)}</div>
        <div className="card-grid">{cards.map(c => { const card = { ...c, id: `codex-${c.baseId}` } as Card; return <CardView key={c.baseId} card={card} />; })}</div>
      </>}
      {tab === 'terms' && <dl className="terms">{Object.values(GLOSSARY).map(g => <div key={g.id}><dt style={{ color: g.color }}>{g.name}</dt><dd>{g.description}</dd></div>)}</dl>}
    </Sheet>
  );
};
