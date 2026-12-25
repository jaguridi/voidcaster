import React from 'react';
import { Gem } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { LAB_BRANCHES, META_UPGRADES_DATABASE, labProgress, upgradeCost } from '../../data/metaUpgrades';
import { LucideIcon } from '../common/LucideIcon';
import { Sheet } from '../common/Sheet';

/** Permanent upgrades bought with the shards every run leaves behind. */
export const QuantumTerminalModal: React.FC = () => {
  const { metaState, isQuantumModalOpen, closeQuantumModal, buyMetaUpgrade } = useGame();
  if (!isQuantumModalOpen) return null;
  const done = Math.round(labProgress(metaState.upgrades) * 100);
  return (
    <Sheet title="Laboratorio cuántico" className="lab-sheet" onClose={closeQuantumModal} aside={<span className="res lv" aria-label={`${metaState.voidShards} esquirlas`}><Gem />{metaState.voidShards}</span>}>
      <p className="soft">Cada incursión deja esquirlas, también cuando mueres. Lo que instales aquí te acompaña desde el principio de todas las siguientes, en cualquier historia.</p>
      <div className="lab-progress"><span className="bar"><i style={{ width: `${done}%` }} /></span><span className="num">{done}% instalado</span></div>
      {LAB_BRANCHES.map(branch => (
        <section key={branch}><h3>{branch}</h3>
          <ul className="lab">{META_UPGRADES_DATABASE.filter(u => u.branch === branch).map(u => {
            const level = Math.min(u.maxLevel, metaState.upgrades[u.id] || 0), max = level >= u.maxLevel, cost = upgradeCost(u, level);
            return (
              <li key={u.id} className={level ? 'owned' : ''}><span className="talent-icon"><LucideIcon name={u.icon} /></span>
                <div><b>{u.name}</b>
                  <span className="pips" aria-label={`Nivel ${level} de ${u.maxLevel}`}>{Array.from({ length: u.maxLevel }, (_, i) => <i key={i} className={i < level ? 'on' : ''} />)}</span>
                  {level > 0 && <p>{u.levels[level - 1]}</p>}
                  {!max && <p className={level ? 'next' : ''}>{level > 0 && <b>Siguiente: </b>}{u.levels[level]}</p>}</div>
                <button className="btn void" disabled={max || metaState.voidShards < cost} aria-label={max ? `${u.name}, completa` : `Instalar ${u.name} por ${cost} esquirlas`} onClick={() => buyMetaUpgrade(u.id)}>{max ? 'Completa' : <><Gem size={16} />{cost}</>}</button></li>
            );
          })}</ul></section>
      ))}
    </Sheet>
  );
};
