import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CHARACTER_CLASSES } from '../../data/classes';
import { SUBCLASSES } from '../../data/subclasses';
import { storyById, type StoryId } from '../../data/stories';
import { sectorPlace } from '../../data/sectors';
import { isPrologue } from '../../data/prologue';
import { nextPurchase } from '../../data/metaUpgrades';
import { getPreferences } from '../../engine/preferences';
import { readRunHistory, type RunRecord } from '../../engine/runHistory';
import { openSettingsDialog } from '../common/Settings';
import { Scene } from '../common/Scene';
import { Sheet } from '../common/Sheet';
import { Codex } from './Codex';
import { ClassPick, StoryPick, type Setup } from './RunSetup';

type View = 'menu' | 'story' | 'class';
type Overlay = 'codex' | 'log' | 'abandon' | null;

/** After an ending, "play again" opens the preparation instead of the menu. */
let toSetup = false;
export const openSetupNext = () => { toSetup = true; };

export const TitleScreen: React.FC = () => {
  const { metaState, openQuantumModal, hasSavedRun, savedRunData, resumeSavedRun, abandonSavedRun, setCorruptionLevel } = useGame();
  const [view, setView] = React.useState<View>(toSetup ? 'class' : 'menu');
  React.useEffect(() => { toSetup = false; }, []);
  const [overlay, setOverlay] = React.useState<Overlay>(null);
  const last = getPreferences().lastSetup;
  const [story, setStory] = React.useState<StoryId>(last?.story ?? 'CORE');
  const [setup, setSetup] = React.useState<Setup>({ classId: last?.classId ?? CHARACTER_CLASSES[0].id, subclass: last?.subclass ?? null, seedText: '' });
  const history = readRunHistory();
  const affordable = (nextPurchase(metaState.upgrades)?.cost ?? Infinity) <= metaState.voidShards;

  /** Same seed, story, operator and difficulty as a run of the log. */
  const repeat = (r: RunRecord) => {
    const sub = SUBCLASSES.find(s => s.name === r.className), cls = CHARACTER_CLASSES.find(c => c.name === r.className);
    setStory((r.story as StoryId) ?? 'CORE');
    setSetup(s => ({ seedText: String(r.seed), classId: sub?.classId ?? cls?.id ?? s.classId, subclass: sub?.id ?? null }));
    setCorruptionLevel(r.corruption);
    setOverlay(null);
    setView('class');
  };
  const backdrop = storyById(story);

  return (
    <main className={`screen title view-${view}`}>
      {view === 'class' ? <Scene key={story} name={backdrop.scene} sector={backdrop.sectors[backdrop.sectors.length - 1]} shade="center" still />
        : <Scene name="title" sector={3} shade={view === 'menu' ? 'left' : 'center'} still={view !== 'menu'} />}

      {view === 'menu' && (
        <div className="title-menu">
          <h1 className="logo">Voidcaster</h1>
          <p className="title-line">La estación sigue transmitiendo. La tripulación murió hace nueve años. Acaban de preguntar por ti.</p>
          <nav aria-label="Menú principal">
            {hasSavedRun && savedRunData && (
              <button className="menu-item main" autoFocus onClick={resumeSavedRun}>Continuar
                <small>{savedRunData.selectedClass.name}. {sectorPlace(savedRunData.sectorId)}, {isPrologue(savedRunData.sectorId) ? 'prólogo' : `planta ${savedRunData.floor}`}{savedRunData.combatSnapshot ? `, turno ${savedRunData.combatSnapshot.state.turnNumber}` : ''}. {savedRunData.playerHp} HP</small></button>
            )}
            <button className={`menu-item ${hasSavedRun ? '' : 'main'}`} onClick={() => (hasSavedRun ? setOverlay('abandon') : setView('story'))}>Nueva incursión</button>
            <button className="menu-item" onClick={openQuantumModal}>Laboratorio cuántico<small>{metaState.voidShards} esquirlas. {affordable ? 'Hay mejoras a tu alcance.' : 'Se ganan en cada incursión, también al morir.'}</small></button>
            <button className="menu-item" onClick={() => setOverlay('codex')}>Códice</button>
            {history.length > 0 && <button className="menu-item" onClick={() => setOverlay('log')}>Bitácora</button>}
            <button className="menu-item" onClick={openSettingsDialog}>Ajustes</button>
          </nav>
        </div>
      )}
      {view === 'story' && <StoryPick onBack={() => setView('menu')} onPick={id => { setStory(id); setView('class'); }} />}
      {view === 'class' && <ClassPick story={story} setup={setup} onChange={patch => setSetup(s => ({ ...s, ...patch }))} onBack={() => setView('story')} />}

      {overlay === 'codex' && <Codex onClose={() => setOverlay(null)} />}
      {overlay === 'abandon' && (
        <Sheet title="Ya tienes una incursión en curso" narrow onClose={() => setOverlay(null)}>
          <p className="soft">Si empiezas otra, perderás la actual para siempre, con las esquirlas que hubiera dado.</p>
          <div className="row end"><button className="btn-ghost" onClick={() => setOverlay(null)}>Conservarla</button><button className="btn danger" onClick={() => { abandonSavedRun(); setOverlay(null); setView('story'); }}>Abandonar y empezar otra</button></div>
        </Sheet>
      )}
      {overlay === 'log' && (
        <Sheet title="Bitácora" onClose={() => setOverlay(null)}>
          <ul className="run-log">{history.map((r, i) => (
            <li key={`${r.date}-${i}`} className={r.victory ? 'won' : ''}>
              <div><b>{r.victory ? storyById((r.story as StoryId) ?? 'CORE').victory.replace(/\.$/, '') : 'Señal perdida'}</b> con {r.className}{r.victory && !r.cause ? null : <p>{r.cause}</p>}
                <small>{sectorPlace(r.sector)}, planta {r.floor}. Dificultad {r.corruption}. Contacto {r.exposure}. Semilla {r.seed}{r.shards ? `. +${r.shards} esquirlas` : ''}</small></div>
              {!hasSavedRun && <button className="btn-ghost" onClick={() => repeat(r)}>Repetirla</button>}
            </li>))}</ul>
        </Sheet>
      )}
    </main>
  );
};
