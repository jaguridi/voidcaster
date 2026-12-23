import React from 'react';
import { useGame } from '../../engine/GameContext';
import { getEpilogue, getPactChronicle } from '../../data/story';
import { getDockNote } from '../../data/prologue';
import { exposureEpilogue, getExposure } from '../../data/resonances';
import { Scene } from '../common/Scene';
import { RunSummary } from './RunSummary';

export const VictoryModal: React.FC = () => {
  const { stats, restartRun, storyFlags, currentEncounter } = useGame();
  const choir = currentEncounter?.id === 's3_boss_choir';
  const score = stats.enemiesDefeated * 250 + stats.creditsEarned * 2 + stats.implantsCollected * 500;
  const epilogue = getEpilogue(storyFlags, currentEncounter?.id);
  const dockNote = getDockNote(storyFlags, currentEncounter?.id);
  const chronicle = [...getPactChronicle(storyFlags), ...(dockNote ? [dockNote] : [])];
  return (
    <main className="screen ending victory">
      <Scene name="victory" sector={3} shade="left" />
      <section className="ending-in">
        <h1>{choir ? 'El coro ha callado' : 'La singularidad está sellada'}</h1>
        <p className="score num">{score.toLocaleString('es')} puntos</p>
        <p className="prose">{exposureEpilogue(getExposure(storyFlags))}</p>
        {epilogue && <div className="epilogue"><h2>{epilogue.title}</h2>{epilogue.paragraphs.map((p, i) => <p key={i} className="prose">{p}</p>)}</div>}
        {chronicle.length > 0 && <ul className="prose chronicle">{chronicle.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        <RunSummary />
        <button className="btn big" onClick={restartRun}>Volver al inicio</button>
      </section>
    </main>
  );
};
