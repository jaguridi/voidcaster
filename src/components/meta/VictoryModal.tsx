import React from 'react';
import { useGame } from '../../engine/GameContext';
import { getEpilogue, getPactChronicle } from '../../data/story';
import { getDockNote } from '../../data/prologue';
import { exposureEpilogue, getExposure } from '../../data/resonances';
import { Scene } from '../common/Scene';
import { RunSummary } from './RunSummary';
import { ShardTally } from './ShardTally';
import { STORIES, storyOfSector } from '../../data/stories';
import { SUBCLASSES } from '../../data/subclasses';

export const VictoryModal: React.FC = () => {
  const { stats, restartRun, storyFlags, currentEncounter, currentSectorId, metaState } = useGame();
  const story = storyOfSector(currentSectorId);
  // The first ending of all is the one that opens the rest of the game.
  const opened = Object.values(metaState.completed ?? {}).reduce((n, x) => n + x, 0) === 1;
  const choir = currentEncounter?.id === 's3_boss_choir';
  const score = stats.enemiesDefeated * 250 + stats.creditsEarned * 2 + stats.implantsCollected * 500;
  const epilogue = getEpilogue(storyFlags, currentEncounter?.id);
  const dockNote = getDockNote(storyFlags, currentEncounter?.id);
  const chronicle = [...getPactChronicle(storyFlags), ...(dockNote ? [dockNote] : [])];
  return (
    <main className="screen ending victory">
      <Scene name={story.victoryScene} sector={currentSectorId} shade="left" />
      <section className="ending-in">
        <h1>{choir ? 'El coro ha callado' : story.id === 'CORE' ? 'La singularidad está sellada' : story.victory.replace(/\.$/, '')}</h1>
        <p className="score num">{score.toLocaleString('es')} puntos</p>
        <p className="prose">{exposureEpilogue(getExposure(storyFlags))}</p>
        {epilogue && <div className="epilogue"><h2>{epilogue.title}</h2>{epilogue.paragraphs.map((p, i) => <p key={i} className="prose">{p}</p>)}</div>}
        {chronicle.length > 0 && <ul className="prose chronicle">{chronicle.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        {opened && <p className="unlock"><b>Se han abierto {STORIES.filter(s => s.expansion).map(s => s.name).join(' y ')}</b>, dos historias con cartas y reglas propias, y {SUBCLASSES.length} especializaciones: dos para cada operador.</p>}
        <ShardTally />
        <RunSummary />
        <button className="btn big" onClick={restartRun}>Volver al inicio</button>
      </section>
    </main>
  );
};
