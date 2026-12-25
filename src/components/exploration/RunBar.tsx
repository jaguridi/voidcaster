import React from 'react';
import { Coins, Cpu, Heart, Layers, Orbit, SlidersHorizontal, Star, TriangleAlert } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { ALERT_PERCENT_PER_LEVEL } from '../../data/encounters';
import { EXPOSURE_COSTS } from '../../data/resonances';
import { openSettingsDialog } from '../common/Settings';
import { RuleChips } from '../common/RuleChips';

/** Persistent run status shown on every screen between fights. */
export const RunBar: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const { playerHp, playerMaxHp, credits, deck, implants, level, xpToNextLevel: xp, alert, voidExposure, currentSectorId, openDeckModal, openImplantsModal } = useGame();
  return (
    <header className="run-bar">
      <div className="run-place"><strong>{title}</strong>{subtitle && <span>{subtitle}</span>}</div>
      <div className="run-res">
        <span className="res hp" data-tip="Vida|No se recupera sola entre combates."><Heart />{playerHp}<small>/{playerMaxHp}</small></span>
        <span className="res cr" data-tip="Créditos|Se gastan en la forja y en algunos encuentros."><Coins />{credits}</span>
        <span className="res lv" data-tip={`Nivel ${level}|${xp ? `${xp.current} de ${xp.required} de experiencia para el siguiente talento.` : 'Nivel máximo.'}`}><Star />{level}<span className="bar"><i style={{ width: `${xp ? Math.min(100, xp.current / Math.max(1, xp.required) * 100) : 100}%` }} /></span></span>
        {alert > 0 && <span className="res al" data-tip={`Alerta ${alert} de 5|Los enemigos del sector tienen +${alert * ALERT_PERCENT_PER_LEVEL}% de vida y daño. Sube al completar más de un nodo por planta.`}><TriangleAlert />{alert}</span>}
        {voidExposure > 0 && <span className="res lv" data-tip={`Contacto con el Vacío ${voidExposure} de 3|${EXPOSURE_COSTS.slice(1, voidExposure + 1).join(' ')}`}><Orbit />{voidExposure}</span>}
        <RuleChips sectorId={currentSectorId} />
      </div>
      <div className="run-tools">
        <button className="icon-btn" onClick={openDeckModal} aria-label="Ver el mazo" data-tip="Mazo"><Layers /><span className="num">{deck.length}</span></button>
        <button className="icon-btn" onClick={openImplantsModal} aria-label="Ver implantes y talentos" data-tip="Implantes y talentos"><Cpu /><span className="num">{implants.length}</span></button>
        <button className="icon-btn" onClick={openSettingsDialog} aria-label="Ajustes"><SlidersHorizontal /></button>
      </div>
    </header>
  );
};
