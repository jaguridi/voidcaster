import React from 'react';
import { ArrowLeft, ArrowRight, HeartPulse, Sparkles } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { upgradeCard } from '../../data/cards';
import { CardView } from '../combat/CardView';
import { Scene } from '../common/Scene';
import { RunBar } from './RunBar';
import { BenchSide } from './BenchSide';
import { isPrologue } from '../../data/prologue';

const REST_HEAL = 0.3; // same fraction GameContext.restHeal applies

export const RestStationModal: React.FC = () => {
  const { playerHp, playerMaxHp, deck, restHeal, upgradeCardInDeck, leaveRestOrShop, currentSectorId } = useGame();
  const dock = isPrologue(currentSectorId);
  const [upgrading, setUpgrading] = React.useState(false);
  const [cardId, setCardId] = React.useState<string | null>(null);
  const heal = Math.min(playerMaxHp - playerHp, Math.round(playerMaxHp * REST_HEAL));
  const options = deck.filter(c => (c.level || 0) < 2 && c.type !== 'MALWARE');
  const card = options.find(c => c.id === cardId);
  return (
    <main className="screen rest">
      <Scene name="rest" sector={1} shade="center" />
      <RunBar title={dock ? 'Camastro del turno de noche' : 'Bahía de crio-recarga'} subtitle="Puedes hacer una sola cosa" />
      {!upgrading ? (
        <section className="reward-in">
          <h1>Unas horas de silencio</h1>
          <div className="offers two">
            <button className="offer talent moss rise" disabled={heal <= 0} onClick={restHeal}><span className="talent-icon"><HeartPulse /></span><strong>Dormir</strong><span className="talent-text">{heal > 0 ? <>Recuperas {heal} HP: de {playerHp} a {playerHp + heal}.</> : 'Ya tienes la vida al máximo.'}</span></button>
            <button className="offer talent gold rise" style={{ '--i': 1 } as React.CSSProperties} disabled={!options.length} onClick={() => setUpgrading(true)}><span className="talent-icon"><Sparkles /></span><strong>Calibrar</strong><span className="talent-text">Mejoras gratis una carta de tu mazo, {dock ? 'hasta que salgas del muelle' : 'para toda la incursión'}.</span></button>
          </div>
          <button className="btn-ghost" onClick={leaveRestOrShop}>Seguir sin descansar</button>
        </section>
      ) : (
        <section className="workbench">
          <header><button className="btn-ghost" onClick={() => { setUpgrading(false); setCardId(null); }}><ArrowLeft size={18} />Volver</button><h1>Elige la carta que quieres calibrar</h1></header>
          <div className="bench">
            <div className="bench-deck card-grid">{options.map(c => <CardView key={c.id} card={c} selected={c.id === cardId} onClick={() => setCardId(c.id)} />)}</div>
            <BenchSide picked={cardId}>{card ? <>
              <div className="versus"><CardView card={card} /><ArrowRight /><CardView card={upgradeCard({ ...card })} /></div>
              <button className="btn" onClick={() => { if (upgradeCardInDeck(card.id, true)) leaveRestOrShop(); }}>Calibrar {card.name}</button>
            </> : <p className="soft">Aquí verás la carta antes y después de la mejora.</p>}</BenchSide>
          </div>
        </section>
      )}
    </main>
  );
};
