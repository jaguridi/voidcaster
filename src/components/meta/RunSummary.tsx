import React from 'react';
import { useGame } from '../../engine/GameContext';
import { ALERT_PERCENT_PER_LEVEL } from '../../data/encounters';

/** Final numbers plus the deck's portrait, shared by defeat and victory. */
export const RunSummary: React.FC = () => {
  const { stats, seed, voidExposure, corruptionLevel, implants, deck } = useGame();
  const rows: Array<[string, React.ReactNode]> = [
    ['Enemigos derrotados', stats.enemiesDefeated], ['Cartas jugadas', stats.cardsPlayed], ['Turnos', stats.turnsTaken], ['Nivel alcanzado', stats.highestLevel],
    ['Créditos ganados', stats.creditsEarned], ['Cartas en el mazo', deck.length], ['Contacto con el Vacío', `${voidExposure} de 3`],
    ['Alerta máxima', stats.highestAlert ? `${stats.highestAlert} (+${stats.highestAlert * ALERT_PERCENT_PER_LEVEL}%)` : 'Sin alerta'], ['Dificultad', corruptionLevel], ['Semilla', seed]
  ];
  return <><dl className="summary">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>
    {implants.length > 0 && <p className="summary-implants"><b>Implantes: </b>{implants.map(i => i.name).join(', ')}.</p>}</>;
};
