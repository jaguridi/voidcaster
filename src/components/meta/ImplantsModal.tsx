import React from 'react';
import { useGame } from '../../engine/GameContext';
import { RARITY_COLOR } from '../../data/labels';
import { implantArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { Sheet } from '../common/Sheet';

export const ImplantsModal: React.FC = () => {
  const { implants, talents, selectedClass, isImplantsModalOpen, closeImplantsModal } = useGame();
  if (!isImplantsModalOpen) return null;
  return (
    <Sheet title="Implantes y talentos" onClose={closeImplantsModal} narrow>
      <ul className="gear">
        {selectedClass && <li><span className="offer-art"><LucideIcon name="Cpu" /></span><div><b>{selectedClass.passiveName}</b><p>{selectedClass.passiveDescription}</p></div></li>}
        {implants.map(i => <li key={i.id} style={{ '--rar': RARITY_COLOR[i.rarity] } as React.CSSProperties}><span className="offer-art"><ArtImage sources={implantArt(i.id)} alt="" fallback={<LucideIcon name={i.icon} />} /></span><div><b>{i.name}</b><p>{i.description}</p></div></li>)}
        {talents.map((t, n) => <li key={`${t.id}-${n}`} className="is-talent"><span className="offer-art"><LucideIcon name={t.icon} /></span><div><b>{t.name}</b><p>{t.description}</p></div></li>)}
      </ul>
      {!implants.length && <p className="soft">Aún no tienes implantes. Los dan los enemigos de élite y los jefes, y se venden en la forja.</p>}
      {!talents.length && <p className="soft">Los talentos se eligen al subir de nivel.</p>}
    </Sheet>
  );
};
