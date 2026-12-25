import React from 'react';
import { ArrowLeft, Dices, FlaskConical, Gem, Lock } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import { expansionsUnlocked } from '../../engine/metaProgress';
import { CHARACTER_CLASSES } from '../../data/classes';
import { resolveClass, subclassById, subclassesOf } from '../../data/subclasses';
import { STORIES, StoryId, storyById } from '../../data/stories';
import { CORRUPTION_LEVELS } from '../../data/corruption';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { CARD_DATABASE } from '../../data/cards';
import { ENERGY_COLOR } from '../../data/labels';
import { hashSeed } from '../../engine/rng';
import { ArtImage } from '../common/ArtImage';
import { classArt, operatorCutout, scene, sectorBackdrop, weaponArt } from '../../art/artPaths';
import { CardView } from '../combat/CardView';
import type { Card } from '../../types/game';

const DOCTRINES: Record<string, string> = {
  CYBER_OPERATIVE: 'Rápido y preciso. Ráfagas para romper el camuflaje, disparos perforantes para los blindajes.',
  EXO_DREADNOUGHT: 'Una fortaleza que arde. Se cubre, rompe escudos ajenos y deja que el plasma haga el resto.',
  NANO_MANCER: 'Despliega drones y corroe. Sus máquinas trabajan mientras espera.',
  VOID_STALKER: 'Paga con su propia sangre y la recupera de sus víctimas. El riesgo es su recurso.'
};
const DEPART: Record<StoryId, string> = { CORE: 'Iniciar descenso', FOSA: 'Bajar por el cable', BUCLE: 'Entrar de guardia' };
const LOCKED = 'Se abre al terminar una historia.';

/** Which story to play. The expansions show what they are before they can be entered. */
export const StoryPick: React.FC<{ onPick: (id: StoryId) => void; onBack: () => void }> = ({ onPick, onBack }) => {
  const { metaState } = useGame();
  const open = expansionsUnlocked(metaState);
  return (
    <div className="story-pick">
      <header><button className="btn-ghost" onClick={onBack}><ArrowLeft size={18} />Volver</button><h1>Elige una historia</h1></header>
      <div className="stories">{STORIES.map((s, i) => {
        const locked = !!s.expansion && !open, wins = metaState.completed?.[s.id] ?? 0, painted = scene(s.scene);
        return (
          <button key={s.id} className={`story rise ${locked ? 'locked' : ''}`} style={{ '--s': s.color, '--i': i } as React.CSSProperties} disabled={locked} onClick={() => onPick(s.id)}>
            <ArtImage sources={[...(painted ? [painted] : []), ...sectorBackdrop(s.sectors[0])]} alt="" lazy={false} className="story-art" />
            <span className="story-text">
              <small>{s.tagline}{wins > 0 && `, terminada ${wins === 1 ? 'una vez' : `${wins} veces`}`}</small>
              <strong>{s.name}</strong>
              <span className="story-intro">{s.intro}</span>
              {s.dynamics.map(d => <span key={d.name} className="story-rule"><b>{d.name}.</b> {d.text}</span>)}
              {locked && <span className="story-lock"><Lock size={18} />{LOCKED}</span>}
            </span>
          </button>
        );
      })}</div>
    </div>
  );
};

export interface Setup { classId: string; subclass: string | null; seedText: string }

/** Operator, specialization, difficulty and seed for one story. */
export const ClassPick: React.FC<{ story: StoryId; setup: Setup; onChange: (patch: Partial<Setup>) => void; onBack: () => void }> = ({ story: storyId, setup, onChange, onBack }) => {
  const { startRun, metaState, openQuantumModal, corruptionLevel, setCorruptionLevel } = useGame();
  const [prologue, setPrologue] = React.useState(() => getPreferences().prologue);
  React.useEffect(() => {
    const sync = () => setPrologue(getPreferences().prologue);
    addEventListener('voidcaster:preferences', sync);
    return () => removeEventListener('voidcaster:preferences', sync);
  }, []);
  const { classId, subclass, seedText } = setup;
  const story = storyById(storyId);
  const base = CHARACTER_CLASSES.find(c => c.id === classId)!;
  const cls = resolveClass(classId, subclass);
  const open = expansionsUnlocked(metaState);
  const barred = !!subclass && !open;
  // The dock teaches with the hand and the loans of the four original operators.
  const dockAvailable = storyId === 'CORE' && !cls.subclass;
  const dock = dockAvailable && prologue;
  const trimmed = seedText.trim();
  const seed = trimmed ? (/^\d+$/.test(trimmed) ? Number(trimmed) >>> 0 : hashSeed(trimmed)) : undefined;
  const deck = Array.from(new Set(cls.startingDeck)).map(id => ({ card: { ...CARD_DATABASE[id], id: `start-${id}` } as Card, n: cls.startingDeck.filter(c => c === id).length }));
  const from = subclassById(subclass)?.expansion;
  const start = () => {
    setPreferences({ lastSetup: { story: storyId, classId, subclass } });
    startRun(classId, corruptionLevel, seed, { prologue: dock, story: storyId, subclass });
  };

  return (
    <div className="class-pick" style={{ '--e': ENERGY_COLOR[cls.primaryEnergy] } as React.CSSProperties}>
      <div className="class-figure" key={cls.avatarImage}>
        {operatorCutout(cls.avatarImage) ? <img src={operatorCutout(cls.avatarImage)} alt="" /> : <ArtImage sources={classArt(cls.avatarImage)} alt="" lazy={false} className="framed" />}
      </div>
      <header className="class-head"><button className="btn-ghost" onClick={onBack}><ArrowLeft size={18} />{story.name}</button></header>
      <div className="class-tabs" role="tablist" aria-label="Operadores">
        {CHARACTER_CLASSES.map(c => (
          <button key={c.id} role="tab" aria-selected={c.id === classId} onClick={() => onChange({ classId: c.id, subclass: null })} style={{ '--e': ENERGY_COLOR[c.primaryEnergy] } as React.CSSProperties}>
            <ArtImage sources={classArt(c.avatarImage)} alt="" lazy={false} /><span>{c.name}</span>
          </button>
        ))}
      </div>
      <section className="class-info" key={`i-${cls.name}`}>
        <h1>{cls.name}</h1>
        <div className="specs" role="group" aria-label="Especialización">
          <button aria-pressed={!cls.subclass} onClick={() => onChange({ subclass: null })}>Original</button>
          {subclassesOf(classId).map(s => <button key={s.id} aria-pressed={cls.subclass === s.id} onClick={() => onChange({ subclass: s.id })}>{!open && <Lock size={15} />}{s.name}</button>)}
        </div>
        <p className="class-doctrine">{cls.subclass ? cls.description : DOCTRINES[base.id]}</p>
        <div className="class-traits">
          <div className="trait hp"><b className="num">{cls.maxHp}</b><span>HP</span></div>
          <div className="trait"><b>{cls.passiveName}</b><span>{cls.passiveDescription}</span></div>
          <div className="trait with-img"><ArtImage sources={weaponArt(cls.weapon.id)} alt="" lazy={false} /><div><b>{cls.weapon.name}</b><span>{cls.weapon.description}</span></div></div>
        </div>
        <div className="class-deck">{deck.map(({ card, n }) => <div key={card.baseId}><CardView card={card} />{n > 1 && <span className="num">×{n}</span>}</div>)}</div>
        {from && from !== story.expansion && <p className="soft small class-note">Sus incursiones encuentran también cartas, implantes y talentos de {storyById(from).name}.</p>}
        <div className="class-setup">
          <label className="field">Dificultad
            <select value={corruptionLevel} onChange={e => setCorruptionLevel(Number(e.target.value))}>{CORRUPTION_LEVELS.map(c => <option key={c.level} value={c.level}>{c.name.replace(/^Nivel (\d): /, '$1. ')}</option>)}</select></label>
          <label className="field">Semilla (opcional)
            <span className="seed"><input type="text" placeholder="Aleatoria" value={seedText} onChange={e => onChange({ seedText: e.target.value.slice(0, 64) })} />
              <button className="icon-btn" type="button" aria-label="Usar la semilla del día" data-tip="Semilla del día|La misma incursión para todos durante el día de hoy." onClick={() => onChange({ seedText: String(hashSeed('daily', new Date().toISOString().slice(0, 10))) })}><Dices /></button></span></label>
        </div>
        <p className="soft small class-note">{CORRUPTION_LEVELS[corruptionLevel].description}</p>
        {dockAvailable && <label className="check class-prologue"><input type="checkbox" checked={prologue} onChange={e => setPreferences({ prologue: e.target.checked })} /><span>Empezar por el Muelle 7<small>Prólogo que enseña a jugar. No cambia la incursión.</small></span></label>}
        <div className="class-go">
          <button className="btn-ghost" onClick={openQuantumModal} data-tip="Laboratorio cuántico|Mejoras permanentes que se compran con esquirlas."><FlaskConical size={18} />Laboratorio<span className="res lv"><Gem />{metaState.voidShards}</span></button>
          <button className="btn big" disabled={barred} onClick={start}>{barred ? LOCKED : dock ? 'Acoplarse al muelle' : DEPART[storyId]}</button>
        </div>
      </section>
    </div>
  );
};
