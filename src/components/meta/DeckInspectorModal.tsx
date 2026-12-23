import React from 'react';
import { useGame } from '../../engine/GameContext';
import type { CardType } from '../../types/game';
import { CARD_TYPE_LABEL } from '../../data/labels';
import { BuildSummary } from '../common/BuildSummary';
import { Sheet } from '../common/Sheet';
import { CardView } from '../combat/CardView';

const TYPES: CardType[] = ['ATTACK', 'PROTOCOL', 'DEPLOYABLE', 'TACTICAL', 'MALWARE'];

const Deck: React.FC = () => {
  const { deck, implants, selectedClass, talents, closeDeckModal } = useGame();
  const [type, setType] = React.useState<CardType | null>(null);
  const shown = deck.filter(c => !type || c.type === type).sort((a, b) => a.energyCost - b.energyCost || a.name.localeCompare(b.name));
  return (
    <Sheet title={`Tu mazo, ${deck.length} cartas`} onClose={closeDeckModal}>
      <div className="tabs" role="group" aria-label="Filtrar por tipo">
        <button aria-pressed={!type} onClick={() => setType(null)}>Todas</button>
        {TYPES.map(t => { const n = deck.filter(c => c.type === t).length; return n > 0 && <button key={t} aria-pressed={type === t} onClick={() => setType(t)}>{CARD_TYPE_LABEL[t]} {n}</button>; })}
      </div>
      <div className="card-grid pad">{shown.map(c => <CardView key={c.id} card={c} />)}</div>
      <BuildSummary deck={deck} implants={implants} weapon={selectedClass?.weapon} talents={talents} />
    </Sheet>
  );
};
export const DeckInspectorModal: React.FC = () => (useGame().isDeckModalOpen ? <Deck /> : null);
