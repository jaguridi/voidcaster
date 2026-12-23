import React from 'react';
import { useGame } from '../../engine/GameContext';
import { SECTORS } from '../../data/sectors';
import { Scene } from '../common/Scene';
import { RunSummary } from './RunSummary';

export const GameOverModal: React.FC = () => {
  const { currentSectorId, currentFloor, restartRun, combatState, metaState, openQuantumModal } = useGame();
  const place = SECTORS.find(s => s.id === currentSectorId)?.name.replace(/^Sector [IVX]+: /, '');
  const killers = combatState?.enemies.filter(e => e.hp > 0).map(e => e.name) ?? [];
  const by = killers.length > 1 ? `${killers.slice(0, -1).join(', ')} y ${killers[killers.length - 1]} han terminado contigo` : killers.length ? `${killers[0]} ha terminado contigo` : 'Tu incursión termina';
  return (
    <main className="screen ending defeat">
      <Scene name="defeat" sector={currentSectorId} shade="left" />
      <section className="ending-in">
        <h1>Señal perdida</h1>
        <p className="prose">{by} en la planta {currentFloor}: {place}. Alguien seguirá escuchando esta frecuencia.</p>
        <RunSummary />
        <p className="soft">Tienes {metaState.voidShards} esquirlas para mejoras permanentes.</p>
        <div className="row"><button className="btn big" onClick={restartRun}>Volver a intentarlo</button><button className="btn-ghost" onClick={openQuantumModal}>Laboratorio cuántico</button></div>
      </section>
    </main>
  );
};
