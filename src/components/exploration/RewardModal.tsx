import React from 'react';
import { RefreshCw, Star } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { TAG_LABELS, cardTags, matchingResonances } from '../../data/resonances';
import { RARITY_COLOR, RARITY_LABEL } from '../../data/labels';
import { implantArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';
import { LucideIcon } from '../common/LucideIcon';
import { Scene } from '../common/Scene';
import { CardView } from '../combat/CardView';
import { RunBar } from './RunBar';
import { DockVoice } from './DockVoice';
import { LOAN_HINT, LOAN_LINE, isPrologue } from '../../data/prologue';

/** Spoils: an elite or boss implant first (when there is one), then one of three cards. */
export const RewardModal: React.FC = () => {
  const { cardRewardChoices, implantRewardChoices, claimImplantReward, claimCardReward, skipReward, pendingLevelUps, implants, currentSectorId, deck, isOpening, rerollsLeft, rerollCardReward } = useGame();
  const [picked, setPicked] = React.useState<string | null>(null);
  const dock = isPrologue(currentSectorId);
  const implantStep = implantRewardChoices.length > 0;
  const chosen = cardRewardChoices.find(c => c.id === picked);
  const links = chosen ? matchingResonances(chosen, implants) : [];
  const copies = chosen ? deck.filter(c => c.baseId === chosen.baseId).length : 0;

  return (
    <main className="screen reward">
      <Scene name={isOpening ? 'lab' : `map_${currentSectorId}`} sector={currentSectorId} shade="center" still />
      <RunBar title={isOpening ? 'Antes de salir' : 'Botín'} subtitle={implantStep ? 'Primero, el implante' : 'Una carta para tu mazo'} />
      {implantStep ? (
        <section className="reward-in" key="implants">
          <h1>Elige un implante</h1>
          {isOpening && <p>Cortesía del laboratorio: empiezas con él puesto.</p>}
          <div className="offers">{implantRewardChoices.map((imp, i) => (
            <article key={imp.id} className="offer rise" style={{ '--i': i, '--rar': RARITY_COLOR[imp.rarity] } as React.CSSProperties}>
              <div className="offer-art"><ArtImage sources={implantArt(imp.id)} alt="" lazy={false} fallback={<LucideIcon name={imp.icon} />} /></div>
              <h2>{imp.name}</h2><small className="rar">{RARITY_LABEL[imp.rarity]}</small><p>{imp.description}</p>
              <button className="btn" onClick={() => claimImplantReward(imp.id)}>Instalar</button>
            </article>))}</div>
          <button className="btn-ghost" onClick={() => claimImplantReward(null)}>No instalar ninguno</button>
        </section>
      ) : (
        <section className="reward-in" key="cards">
          <h1>{dock ? 'Elige un préstamo' : isOpening ? 'Coge algo de la taquilla' : 'Añade una carta'}</h1>
          {dock && <DockVoice voice={LOAN_LINE} hint={LOAN_HINT} />}
          <div className="reward-cards">{cardRewardChoices.map((card, i) => (
            <div key={card.id} className={`rise ${picked && picked !== card.id ? 'aside' : ''}`} style={{ '--i': i } as React.CSSProperties}>
              <CardView card={card} selected={picked === card.id} onClick={() => (picked === card.id ? claimCardReward(card) : setPicked(card.id))} />
            </div>))}</div>
          <p className="reward-note" aria-live="polite">{chosen
            ? <>{links.length ? <b>Activa {links.map(r => r.name).join(' y ')}. </b> : null}{cardTags(chosen).map(t => TAG_LABELS[t]).join(', ')}.{copies ? ` Ya tienes ${copies} en el mazo.` : ' Aún no la tienes.'}</>
            : 'Toca una carta para elegirla, o mantenla pulsada para ver su detalle. Un mazo pequeño roba antes sus mejores cartas: también puedes no llevarte ninguna.'}</p>
          {pendingLevelUps > 0 && <p className="reward-level"><Star />Has subido de nivel. Después eliges un talento.</p>}
        </section>
      )}
      {!implantStep && <footer className="foot-bar">
        {rerollsLeft > 0 && cardRewardChoices.length > 0 && !dock && <button className="btn-ghost" onClick={() => { setPicked(null); rerollCardReward(); }} data-tip={`Segunda opinión|Cambia estas cartas por otras. Te ${rerollsLeft === 1 ? 'queda 1 cambio' : `quedan ${rerollsLeft} cambios`} en esta incursión.`}><RefreshCw size={17} />Otras cartas ({rerollsLeft})</button>}
        <button className="btn-ghost" onClick={skipReward}>No añadir carta</button>
        <button className="btn" disabled={!chosen} onClick={() => chosen && claimCardReward(chosen)}>{chosen ? `Añadir ${chosen.name}` : 'Elige una carta'}</button>
      </footer>}
    </main>
  );
};
