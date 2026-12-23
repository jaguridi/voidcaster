import React from 'react';
import { ArrowLeft, Dices } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { CHARACTER_CLASSES } from '../../data/classes';
import { CORRUPTION_LEVELS } from '../../data/corruption';
import { sectorById } from '../../data/sectors';
import { isPrologue } from '../../data/prologue';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { CARD_DATABASE } from '../../data/cards';
import { ENERGY_COLOR } from '../../data/labels';
import { hashSeed } from '../../engine/rng';
import { readRunHistory } from '../../engine/runHistory';
import { openSettingsDialog } from '../common/Settings';
import { Scene } from '../common/Scene';
import { Sheet } from '../common/Sheet';
import { ArtImage } from '../common/ArtImage';
import { classArt, operatorCutout, weaponArt } from '../../art/artPaths';
import { CardView } from '../combat/CardView';
import { Codex } from './Codex';
import type { Card } from '../../types/game';

const DOCTRINES: Record<string, string> = {
  CYBER_OPERATIVE: 'Rápido y preciso. Ráfagas para romper el camuflaje, disparos perforantes para los blindajes.',
  EXO_DREADNOUGHT: 'Una fortaleza que arde. Se cubre, rompe escudos ajenos y deja que el plasma haga el resto.',
  NANO_MANCER: 'Despliega drones y corroe. Sus máquinas trabajan mientras espera.',
  VOID_STALKER: 'Paga con su propia sangre y la recupera de sus víctimas. El riesgo es su recurso.'
};
type View = 'menu' | 'class';
type Overlay = 'codex' | 'log' | 'abandon' | null;

export const TitleScreen: React.FC = () => {
  const { startRun, metaState, openQuantumModal, hasSavedRun, savedRunData, resumeSavedRun, abandonSavedRun, corruptionLevel, setCorruptionLevel } = useGame();
  const [view, setView] = React.useState<View>('menu');
  const [overlay, setOverlay] = React.useState<Overlay>(null);
  const [classId, setClassId] = React.useState(CHARACTER_CLASSES[0].id);
  const [seedText, setSeedText] = React.useState('');
  const [prologue, setPrologue] = React.useState(() => getPreferences().prologue);
  React.useEffect(() => {
    const sync = () => setPrologue(getPreferences().prologue);
    addEventListener('voidcaster:preferences', sync);
    return () => removeEventListener('voidcaster:preferences', sync);
  }, []);
  const cls = CHARACTER_CLASSES.find(c => c.id === classId)!;
  const history = readRunHistory();
  const trimmed = seedText.trim();
  const seed = trimmed ? (/^\d+$/.test(trimmed) ? Number(trimmed) >>> 0 : hashSeed(trimmed)) : undefined;
  const sector = savedRunData ? sectorById(savedRunData.sectorId).name.replace(/^Sector [IVX]+: /, '') : '';
  const deck = Array.from(new Set(cls.startingDeck)).map(id => ({ card: { ...CARD_DATABASE[id], id: `start-${id}` } as Card, n: cls.startingDeck.filter(c => c === id).length }));

  return (
    <main className={`screen title view-${view}`}>
      {view === 'menu' ? <Scene name="title" sector={3} shade="left" /> : <Scene name="title" sector={3} shade="center" still />}

      {view === 'menu' && (
        <div className="title-menu">
          <h1 className="logo">Voidcaster</h1>
          <p className="title-line">La estación sigue transmitiendo. La tripulación murió hace nueve años. Acaban de preguntar por ti.</p>
          <nav aria-label="Menú principal">
            {hasSavedRun && savedRunData && (
              <button className="menu-item main" autoFocus onClick={resumeSavedRun}>Continuar
                <small>{savedRunData.selectedClass.name}. {sector}, {isPrologue(savedRunData.sectorId) ? 'prólogo' : `planta ${savedRunData.floor}`}{savedRunData.combatSnapshot ? `, turno ${savedRunData.combatSnapshot.state.turnNumber}` : ''}. {savedRunData.playerHp} HP</small></button>
            )}
            <button className={`menu-item ${hasSavedRun ? '' : 'main'}`} onClick={() => (hasSavedRun ? setOverlay('abandon') : setView('class'))}>Nueva incursión</button>
            <button className="menu-item" onClick={openQuantumModal}>Laboratorio cuántico<small>{metaState.voidShards} esquirlas para mejoras permanentes</small></button>
            <button className="menu-item" onClick={() => setOverlay('codex')}>Códice</button>
            {history.length > 0 && <button className="menu-item" onClick={() => setOverlay('log')}>Bitácora</button>}
            <button className="menu-item" onClick={openSettingsDialog}>Ajustes</button>
          </nav>
        </div>
      )}

      {view === 'class' && (
        <div className="class-pick" style={{ '--e': ENERGY_COLOR[cls.primaryEnergy] } as React.CSSProperties}>
          <div className="class-figure" key={cls.id}>
            {operatorCutout(cls.avatarImage) ? <img src={operatorCutout(cls.avatarImage)} alt="" /> : <ArtImage sources={classArt(cls.avatarImage)} alt="" lazy={false} className="framed" />}
          </div>
          <header className="class-head"><button className="btn-ghost" onClick={() => setView('menu')}><ArrowLeft size={18} />Volver</button></header>
          <div className="class-tabs" role="tablist" aria-label="Operadores">
            {CHARACTER_CLASSES.map(c => (
              <button key={c.id} role="tab" aria-selected={c.id === classId} onClick={() => setClassId(c.id)} style={{ '--e': ENERGY_COLOR[c.primaryEnergy] } as React.CSSProperties}>
                <ArtImage sources={classArt(c.avatarImage)} alt="" lazy={false} /><span>{c.name}</span>
              </button>
            ))}
          </div>
          <section className="class-info" key={`i-${cls.id}`}>
            <h1>{cls.name}</h1>
            <p className="class-doctrine">{DOCTRINES[cls.id]}</p>
            <div className="class-traits">
              <div className="trait hp"><b className="num">{cls.maxHp}</b><span>HP</span></div>
              <div className="trait"><b>{cls.passiveName}</b><span>{cls.passiveDescription}</span></div>
              <div className="trait with-img"><ArtImage sources={weaponArt(cls.weapon.id)} alt="" lazy={false} /><div><b>{cls.weapon.name}</b><span>{cls.weapon.description}</span></div></div>
            </div>
            <div className="class-deck">{deck.map(({ card, n }) => <div key={card.baseId}><CardView card={card} />{n > 1 && <span className="num">×{n}</span>}</div>)}</div>
            <div className="class-setup">
              <label className="field">Dificultad
                <select value={corruptionLevel} onChange={e => setCorruptionLevel(Number(e.target.value))}>{CORRUPTION_LEVELS.map(c => <option key={c.level} value={c.level}>{c.name.replace(/^Nivel (\d): /, '$1. ')}</option>)}</select></label>
              <label className="field">Semilla (opcional)
                <span className="seed"><input type="text" placeholder="Aleatoria" value={seedText} onChange={e => setSeedText(e.target.value.slice(0, 64))} />
                  <button className="icon-btn" type="button" aria-label="Usar la semilla del día" data-tip="Semilla del día|La misma incursión para todos durante el día de hoy." onClick={() => setSeedText(String(hashSeed('daily', new Date().toISOString().slice(0, 10))))}><Dices /></button></span></label>
            </div>
            <p className="soft small class-note">{CORRUPTION_LEVELS[corruptionLevel].description}</p>
            <label className="check class-prologue"><input type="checkbox" checked={prologue} onChange={e => setPreferences({ prologue: e.target.checked })} /><span>Empezar por el Muelle 7<small>Prólogo que enseña a jugar. No cambia la incursión.</small></span></label>
            <button className="btn big" onClick={() => startRun(classId, corruptionLevel, seed, { prologue })}>{prologue ? 'Acoplarse al muelle' : 'Iniciar descenso'}</button>
          </section>
        </div>
      )}

      {overlay === 'codex' && <Codex onClose={() => setOverlay(null)} />}
      {overlay === 'abandon' && (
        <Sheet title="Ya tienes una incursión en curso" narrow onClose={() => setOverlay(null)}>
          <p className="soft">Si empiezas otra, perderás la actual para siempre.</p>
          <div className="row end"><button className="btn-ghost" onClick={() => setOverlay(null)}>Conservarla</button><button className="btn danger" onClick={() => { abandonSavedRun(); setOverlay(null); setView('class'); }}>Abandonar y empezar otra</button></div>
        </Sheet>
      )}
      {overlay === 'log' && (
        <Sheet title="Bitácora" onClose={() => setOverlay(null)}>
          <ul className="run-log">{history.map((r, i) => (
            <li key={`${r.date}-${i}`} className={r.victory ? 'won' : ''}>
              <div><b>{r.victory ? 'Singularidad sellada' : 'Señal perdida'}</b> con {r.className}<p>{r.cause}</p>
                <small>Sector {r.sector}, planta {r.floor}. Dificultad {r.corruption}. Contacto {r.exposure}. Semilla {r.seed}</small></div>
              {!hasSavedRun && <button className="btn-ghost" onClick={() => { setSeedText(String(r.seed)); setCorruptionLevel(r.corruption); const c = CHARACTER_CLASSES.find(x => x.name === r.className); if (c) setClassId(c.id); setOverlay(null); setView('class'); }}>Repetirla</button>}
            </li>))}</ul>
        </Sheet>
      )}
    </main>
  );
};
