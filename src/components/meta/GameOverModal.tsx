import React from 'react';
import { FlaskConical } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { sectorPlace } from '../../data/sectors';
import { Scene } from '../common/Scene';
import { RunSummary } from './RunSummary';
import { ShardTally } from './ShardTally';
import { openSetupNext } from './TitleScreen';

export const GameOverModal: React.FC = () => {
  const { currentSectorId, currentFloor, restartRun, combatState, openQuantumModal } = useGame();
  const killers = combatState?.enemies.filter(e => e.hp > 0).map(e => e.name) ?? [];
  const by = killers.length > 1 ? `${killers.slice(0, -1).join(', ')} y ${killers[killers.length - 1]} han terminado contigo` : killers.length ? `${killers[0]} ha terminado contigo` : 'Tu incursión termina';
  return (
    <main className="screen ending defeat">
      <Scene name="defeat" sector={currentSectorId} shade="left" />
      <section className="ending-in">
        <h1>Señal perdida</h1>
        <p className="prose">{by} en la planta {currentFloor}: {sectorPlace(currentSectorId)}. Lo que has sacado de ahí abajo sirve para la próxima.</p>
        <ShardTally />
        <div className="row"><button className="btn big" onClick={openQuantumModal}><FlaskConical size={20} />Ir al laboratorio</button><button className="btn-ghost" onClick={() => { openSetupNext(); restartRun(); }}>Volver a intentarlo</button></div>
        <RunSummary />
      </section>
    </main>
  );
};
