import React from 'react';
import { Gem } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { META_UPGRADES_DATABASE } from '../../data/metaUpgrades';
import { LucideIcon } from '../common/LucideIcon';
import { Sheet } from '../common/Sheet';

/** Permanent upgrades bought with shards earned in every run. */
export const QuantumTerminalModal: React.FC = () => {
  const { metaState, isQuantumModalOpen, closeQuantumModal, buyMetaUpgrade } = useGame();
  if (!isQuantumModalOpen) return null;
  return (
    <Sheet title="Laboratorio cuántico" onClose={closeQuantumModal} aside={<span className="res lv"><Gem />{metaState.voidShards}</span>}>
      <p className="soft">Ganas esquirlas en cada incursión, también cuando mueres. Estas mejoras valen para todas las siguientes.</p>
      <ul className="lab">{META_UPGRADES_DATABASE.map(u => {
        const level = metaState.upgrades[u.id] || 0, max = level >= u.maxLevel, cost = Math.round(u.cost * (1 + level * 0.75));
        return <li key={u.id}><span className="talent-icon"><LucideIcon name={u.icon} /></span>
          <div><b>{u.name}</b><p>{u.description}</p><span className="pips" aria-label={`Nivel ${level} de ${u.maxLevel}`}>{Array.from({ length: u.maxLevel }, (_, i) => <i key={i} className={i < level ? 'on' : ''} />)}</span></div>
          <button className="btn void" disabled={max || metaState.voidShards < cost} onClick={() => buyMetaUpgrade(u.id, cost)}>{max ? 'Completa' : <><Gem size={16} />{cost}</>}</button></li>;
      })}</ul>
    </Sheet>
  );
};
