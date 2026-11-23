import { useState } from 'react';
import { useGame } from '../../engine/GameContext';
import { CHARACTER_CLASSES } from '../../data/classes';
import { CORRUPTION_LEVELS } from '../../data/corruption';
import { CARD_DATABASE } from '../../data/cards';
import { hashSeed } from '../../engine/rng';
import { readRunHistory } from '../../engine/runHistory';
import { signalArt } from '../../art/signalArt';
import { openSettingsDialog } from '../common/Settings';

const DOCTRINES: Record<string, string> = {
  CYBER_OPERATIVE: 'Rompe el camuflaje con ráfagas. Reserva la perforación para los blindajes. Tu primera mano te permite elegir a quién silenciar.',
  EXO_DREADNOUGHT: 'Provoca quemaduras al romper escudos. Alterna protección y plasma; dejar actuar a un enemigo que arde puede ser una decisión táctica.',
  NANO_MANCER: 'Despliega drones y acumula corrosión. Los apoyos enemigos son tu primer objetivo: no dejes que reparen tu trabajo.',
  VOID_STALKER: 'Convierte salud en recursos y recupera vida con Sifón. Una carta de sacrificio sigue cobrando su coste aunque elimine al último enemigo.'
};

export function ClassSelectModal() {
  const { startRun, metaState, openQuantumModal, hasSavedRun, savedRunData, resumeSavedRun, abandonSavedRun, corruptionLevel, setCorruptionLevel } = useGame();
  const [classId, selectClass] = useState(CHARACTER_CLASSES[0].id);
  const [seedText, setSeed] = useState('');
  const cls = CHARACTER_CLASSES.find(c => c.id === classId)!;
  const history = readRunHistory();
  const numericSeed = seedText.trim() ? (/^\d+$/.test(seedText.trim()) ? Number(seedText) >>> 0 : hashSeed(seedText.trim())) : undefined;
  return <main className="bridge-shell">
    <header className="bridge-header"><span className="signal-label">Registro de expedición / 02.2</span><div className="bridge-header-actions"><button className="quiet-button" onClick={openQuantumModal}>Terminal cuántico · {metaState.voidShards} esquirlas</button><button className="header-settings-btn" aria-label="Ajustes de audio y accesibilidad" onClick={openSettingsDialog}>Ajustes</button></div></header>
    <div className="bridge-layout">
      <section className="bridge-window">
        <div className="signal-label">Última transmisión · 03:17:09</div>
        <h1>VOIDCASTER<span>Al otro lado<br />del silencio.</span></h1>
        <img className="bridge-scene" src={signalArt('bridge', 'singularity')} alt="Una estación abandonada recortada ante una singularidad rodeada de luz violeta" />
        <p className="bridge-transmission">«La estación sigue transmitiendo.<br />La tripulación murió hace nueve años.<br /><em>Acaban de preguntar por ti.</em>»</p>
        <div className="bridge-coordinate"><span>KEPLER // SEÑAL EXTERIOR</span><span>ORIGEN: IMPOSIBLE</span></div>
      </section>
      <section className="bridge-command" aria-label="Preparar incursión">
        {hasSavedRun && savedRunData && <div className="resume-panel"><div className="signal-label">Operador localizado</div><h2>Tu incursión sigue ahí.</h2><p>Sector {savedRunData.sectorId} · planta {savedRunData.floor}{savedRunData.combatSnapshot ? ` · turno ${savedRunData.combatSnapshot.state.turnNumber}` : ''} · {savedRunData.playerHp} HP</p><button className="signal-button" onClick={resumeSavedRun}>Continuar incursión</button><button className="quiet-button" onClick={abandonSavedRun}>Abandonar esta incursión</button></div>}
        <div className="signal-label">01 / Selecciona tu operador</div>
        <div className="operator-tabs" role="group" aria-label="Clases">{CHARACTER_CLASSES.map((c, i) => <button key={c.id} aria-pressed={c.id === classId} onClick={() => selectClass(c.id)}><span>0{i + 1}</span>{c.name}</button>)}</div>
        <div className="operator-dossier"><img src={signalArt('classes', cls.avatarImage)} alt={`Equipo de ${cls.name}`} /><div><div className="signal-label">{cls.archetype}</div><h2>{cls.name}</h2><p>{DOCTRINES[cls.id]}</p><div className="operator-vitals">{cls.maxHp} HP base <span>•</span> {cls.primaryEnergy} <span>•</span> {cls.startingDeck.length} cartas</div></div></div>
        <details className="loadout-details"><summary>Equipo inicial y pasiva</summary><h3>{cls.passiveName}</h3><p>{cls.passiveDescription}</p><h3>{cls.weapon.name}</h3><p>{cls.weapon.description}</p><p>{Array.from(new Set(cls.startingDeck)).map(id => `${CARD_DATABASE[id].name} ×${cls.startingDeck.filter(c => c === id).length}`).join(' · ')}</p></details>
        <div className="launch-config"><label><span className="signal-label">02 / Hostilidad inicial</span><select aria-label="Dificultad inicial" value={corruptionLevel} onChange={e => setCorruptionLevel(Number(e.target.value))}>{CORRUPTION_LEVELS.map(c => <option key={c.level} value={c.level}>{c.name}</option>)}</select></label><p>{CORRUPTION_LEVELS[corruptionLevel].description}</p>
          <label><span className="signal-label">03 / Coordenadas de la incursión</span><input aria-label="Semilla de la incursión" placeholder="Aleatoria · escribe una semilla para repetir" value={seedText} onChange={e => setSeed(e.target.value.slice(0, 64))} /></label>
          <div className="seed-row"><button className="quiet-button" onClick={() => setSeed(String(hashSeed('daily', new Date().toISOString().slice(0, 10))))}>Coordenadas del día</button><small>{numericSeed === undefined ? 'Las mejoras cuánticas siguen activas.' : `Semilla: ${numericSeed} · mismas decisiones y equipo, mismos resultados.`}</small></div>
        </div>
        <button className="launch-button" disabled={hasSavedRun} onClick={() => startRun(classId, corruptionLevel, numericSeed)}>{hasSavedRun ? 'Continúa o abandona tu incursión guardada' : 'Iniciar descenso'} <span aria-hidden="true">↗</span></button>
        <p className="muted-copy launch-note">Tres sectores. Un mazo que evoluciona. En cada sector podrás aceptar tecnología prohibida y su coste permanente.</p>
      </section>
    </div>
    <footer className="bridge-footer"><span className="signal-label">No estás solo en la frecuencia.</span><span>Cartas tácticas · ciencia ficción · horror cósmico</span></footer>
    {history.length > 0 && <details className="history-panel"><summary>Bitácora · últimas {history.length} incursiones</summary>{history.map((r, i) => <article key={`${r.date}-${i}`}><strong>{r.victory ? 'Extracción' : 'Señal perdida'} · {r.className}</strong><span>S{r.sector}:P{r.floor} · C{r.corruption} · contacto {r.exposure} · semilla {r.seed}</span><p>{r.cause}</p><button className="quiet-button" onClick={() => { setSeed(String(r.seed)); const found = CHARACTER_CLASSES.find(c => c.name === r.className); if (found) selectClass(found.id); setCorruptionLevel(r.corruption); }}>Preparar estas coordenadas</button></article>)}</details>}
  </main>;
}
