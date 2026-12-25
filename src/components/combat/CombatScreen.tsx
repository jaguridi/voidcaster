import React from 'react';
import { Coins, Cpu, Layers, Orbit, ScrollText, SlidersHorizontal, Sparkles, Star, Volume2, VolumeX, X } from 'lucide-react';
import { useGame } from '../../engine/GameContext';
import type { CombatEngine } from '../../engine/CombatEngine';
import type { Enemy } from '../../types/game';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { meetEnemies } from '../../engine/codex';
import { EXPOSURE_COSTS } from '../../data/resonances';
import { sectorPlace } from '../../data/sectors';
import { RuleChips } from '../common/RuleChips';
import { RETRY_LINE, guideFor, isPrologue } from '../../data/prologue';
import { SoundFX } from '../../audio/SoundFX';
import { ArtImage } from '../common/ArtImage';
import { openSettingsDialog } from '../common/Settings';
import { enemyArt, enemyCutout, sectorBackdrop } from '../../art/artPaths';
import { EnemyFigure } from './EnemyFigure';
import { PlayerFigure, WeaponButton } from './PlayerFigure';
import { HandView, type HandCardLivePreview } from './HandView';
import { EnemyDossier } from './EnemyDossier';
import { ParticleCanvas } from './ParticleCanvas';
import { Coach } from './Coach';
import { useStageActors, useStageCues, useStatusCallouts, useWarmEffects } from './useStageCues';
import { ENERGY_COLOR } from '../../data/labels';

type Preview = ReturnType<CombatEngine['previewCard']>;
const BOSS_INTRO_MS = 2600;

export const CombatScreen: React.FC = () => {
  const game = useGame();
  const { combatState: state, combatEngine: engine, currentSectorId, currentFloor, currentEncounter, combatRewards, credits, implants, level, selectTarget, playCard, useWeapon: fireWeapon, endTurn, proceedAfterCombat, openDeckModal, openImplantsModal, isMuted, toggleMute, dockRetries, skipPrologue } = game;
  const dock = isPrologue(currentSectorId);

  const root = React.useRef<HTMLDivElement>(null);
  const [armedId, setArmedId] = React.useState<string | null>(null);
  const [focusId, setFocusId] = React.useState<string | null>(null);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [foeId, setFoeId] = React.useState<string | null>(null);
  const [lethal, setLethal] = React.useState<{ cardId: string; targetId?: string } | null>(null);
  const [showLog, setShowLog] = React.useState(false);
  const [dossier, setDossier] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ text: string; key: number; tone?: string } | null>(null);
  const [phaseName, setPhaseName] = React.useState<string | null>(null);
  const [coach, setCoach] = React.useState(!getPreferences().tutorialSeen);
  const [quickPlay, setQuickPlay] = React.useState(getPreferences().quickPlay);
  const [showSpoils, setShowSpoils] = React.useState(false);
  const [intro, setIntro] = React.useState<Enemy | null>(null);

  React.useEffect(() => {
    let seen = getPreferences().tutorialSeen;
    // Only a change of the tutorial itself opens or closes the guide, not the volume.
    const sync = () => { const p = getPreferences(); if (p.tutorialSeen !== seen) { seen = p.tutorialSeen; setCoach(!seen); } setQuickPlay(p.quickPlay); };
    addEventListener('voidcaster:preferences', sync);
    return () => removeEventListener('voidcaster:preferences', sync);
  }, []);

  const say = React.useCallback((text: string, tone?: string) => setNotice({ text, tone, key: performance.now() }), []);
  React.useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 1700); return () => clearTimeout(t); }, [notice]);
  React.useEffect(() => { if (!phaseName) return; const t = setTimeout(() => setPhaseName(null), 1900); return () => clearTimeout(t); }, [phaseName]);

  const endCoach = React.useCallback(() => { setCoach(false); if (!isPrologue(currentSectorId)) setPreferences({ tutorialSeen: true }); }, [currentSectorId]);
  const retries = React.useRef(dockRetries);
  React.useEffect(() => { if (dockRetries > retries.current) { say(RETRY_LINE); setCoach(!getPreferences().tutorialSeen); } retries.current = dockRetries; }, [dockRetries, say]);

  useStageCues(root, setPhaseName);
  useWarmEffects(root);
  useStatusCallouts(state);
  const actors = useStageActors(state);

  const foeIds = state?.enemies.map(e => e.id).join() ?? '';
  React.useEffect(() => { if (foeIds) meetEnemies(foeIds.split(',')); }, [foeIds]);

  // Boss entrance: once per boss fight, only on a fresh first turn.
  const introFor = React.useRef<string | null>(null);
  const introKey = currentEncounter?.tier === 'BOSS' && state && state.turnNumber === 1 && state.cardsPlayedThisTurn === 0 ? `${currentEncounter.id}#${state.seed}` : null;
  React.useEffect(() => {
    if (!introKey || introFor.current === introKey) return;
    introFor.current = introKey;
    setIntro(state?.enemies.find(e => e.isBoss) ?? null);
    SoundFX.bossIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introKey]);
  React.useEffect(() => { if (!intro) return; const t = setTimeout(() => setIntro(null), BOSS_INTRO_MS); return () => clearTimeout(t); }, [intro]);

  // Resonance callout.
  const resonance = React.useRef<Record<string, number>>({});
  React.useEffect(() => {
    const counts = state?.resonanceCounts ?? {};
    const names = [...new Set(Object.entries(counts).filter(([k, n]) => n > (resonance.current[k] ?? 0)).map(([k]) => implants.find(i => i.id === k.split(':')[0])?.name).filter(Boolean))];
    resonance.current = { ...counts };
    if (names.length) { say(names.join(' · '), 'void'); SoundFX.resonanceTrigger(); }
  }, [state?.resonanceCounts, implants, say]);

  // Let the last enemy finish dying before the spoils appear.
  const won = !!state?.isCombatOver && state.result === 'VICTORY';
  React.useEffect(() => {
    if (!won) { setShowSpoils(false); return; }
    const p = getPreferences();
    const t = setTimeout(() => setShowSpoils(true), p.motion ? (currentEncounter?.tier === 'BOSS' ? 1900 : 1150) / p.speed : 150);
    return () => clearTimeout(t);
  }, [won, currentEncounter?.tier]);

  const previews = React.useMemo(() => {
    const byId: Record<string, Preview> = {}, live: Record<string, HandCardLivePreview> = {};
    if (!state || !engine || !state.isPlayerTurn || state.isCombatOver) return { byId, live };
    const aimed = foeId && state.enemies.some(e => e.instanceId === foeId) ? foeId : state.selectedTargetId;
    const at = state.enemies.findIndex(e => e.instanceId === aimed);
    for (const card of state.hand) {
      if (!engine.canPlayCard(card)) continue;
      const pv = engine.previewCard(card.id, aimed ?? undefined);
      byId[card.id] = pv;
      const rows = card.target === 'ALL_ENEMIES' ? pv.targets : pv.targets.slice(at, at + 1);
      live[card.id] = {
        // Area cards show the per-enemy figure they print, so only single-target totals are replaced.
        predictedDamage: card.damage && card.target !== 'ALL_ENEMIES' ? rows.reduce((n, t) => n + Math.max(0, t.hpLoss + t.shieldLoss), 0) : null,
        predictedShield: card.shield ? Math.max(0, pv.shieldDelta) : null,
        triggersResonance: pv.resonanceActivations.length > 0,
        isLethal: pv.result === 'DEFEAT'
      };
    }
    return { byId, live };
  }, [state, engine, foeId]);

  const commit = React.useCallback((cardId: string, targetId?: string) => {
    setArmedId(null); setFocusId(null); setLethal(null); setFoeId(null);
    playCard(cardId, targetId);
  }, [playCard]);

  /** Every way of playing a card ends here; self-lethal cards ask first. */
  const attempt = React.useCallback((cardId: string, targetId?: string) => {
    if (!state || !engine) return;
    const card = state.hand.find(c => c.id === cardId);
    if (!card || !engine.canPlayCard(card)) return;
    const target = targetId ?? state.selectedTargetId ?? undefined;
    if (engine.previewCard(cardId, target).result === 'DEFEAT') { setLethal({ cardId, targetId: target }); return; }
    commit(cardId, target);
  }, [state, engine, commit]);

  const tap = React.useCallback((cardId: string) => {
    if (quickPlay || armedId === cardId) attempt(cardId); else setArmedId(cardId);
  }, [armedId, attempt, quickPlay]);

  const release = React.useCallback(() => setArmedId(null), []);
  const refuse = React.useCallback((cardId: string) => {
    if (!state || !engine) return;
    const card = state.hand.find(c => c.id === cardId);
    SoundFX.errorBuzz();
    say(!card || !state.isPlayerTurn ? 'Espera tu turno' : state.energy < engine.getCardEffectiveCost(card) ? 'Te falta energía' : 'Esta carta no se puede jugar');
  }, [engine, say, state]);

  const weapon = React.useCallback(() => {
    if (!state || !engine) return;
    if (engine.canUseWeapon()) { fireWeapon(); return; }
    SoundFX.errorBuzz();
    say(!state.isPlayerTurn ? 'Espera tu turno' : state.weapon.currentCooldown > 0 ? 'El arma se está recargando' : 'Te falta energía');
  }, [engine, fireWeapon, say, state]);

  const finish = React.useCallback(() => { setArmedId(null); setFocusId(null); endTurn(); }, [endTurn]);

  React.useEffect(() => {
    if (!state || !engine || state.isCombatOver) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { if (showLog) setShowLog(false); else if (dossier) setDossier(null); else if (lethal) setLethal(null); else if (intro) setIntro(null); else setArmedId(null); return; }
      if (showLog || dossier || lethal || document.querySelector('.coach.read') || intro || document.querySelector('.veil') || !state.isPlayerTurn) return;
      if (k >= '1' && k <= '9') {
        const card = state.hand[Number(k) - 1];
        if (card) { e.preventDefault(); if (engine.canPlayCard(card)) tap(card.id); else refuse(card.id); }
      } else if (k === 'enter' && armedId && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); attempt(armedId); }
      else if (k === 'q' && state.enemies.length > 1) { const i = state.enemies.findIndex(x => x.instanceId === state.selectedTargetId); selectTarget(state.enemies[(i + 1) % state.enemies.length].instanceId); }
      else if (k === 'w') weapon();
      else if (k === 'e' && !armedId) finish();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [armedId, attempt, dossier, engine, finish, intro, lethal, refuse, selectTarget, showLog, state, tap, weapon]);

  if (!state || !engine) return <div className="screen combat" />;

  const { isPlayerTurn, hand, enemies, selectedTargetId, isCombatOver } = state;
  const interactive = isPlayerTurn && !isCombatOver && !lethal;
  const armed = hand.find(c => c.id === armedId && engine.canPlayCard(c));
  const shownCard = hand.find(c => c.id === (dragId ?? armed?.id ?? focusId));
  const shown = shownCard ? previews.byId[shownCard.id] : undefined;
  const aiming = !!shownCard && shownCard.target === 'ENEMY' && (!!dragId || !!armed);
  const intents = isCombatOver ? [] : engine.getIntentPreviews();
  const incoming = intents.reduce((n, p) => n + (p.type === 'ATTACK' ? p.hpLoss : 0), 0);
  const hasIncoming = isPlayerTurn && intents.some(p => p.type === 'ATTACK' && !p.stunned);
  const exposure = state.voidExposure ?? 0;
  const canAct = interactive && (hand.some(c => engine.canPlayCard(c)) || engine.canUseWeapon());
  const dossierEnemy = dossier ? enemies.find(e => e.instanceId === dossier) : undefined;

  const spoils = (state.defeatedEnemies ?? []).filter(e => !e.isSummon);
  const wonCredits = combatRewards?.credits ?? spoils.reduce((n, e) => n + (e.rewards?.credits || 0), 0) + (state.creditsGained || 0);
  const wonXp = combatRewards?.xp ?? spoils.reduce((n, e) => n + (e.rewards?.xp || 0), 0);

  const effects = shown && shownCard ? [
    shown.hpDelta < 0 && `Pierdes ${-shown.hpDelta} HP`,
    shown.energyDelta + engine.getCardEffectiveCost(shownCard) > 0 && `Ganas ${shown.energyDelta + engine.getCardEffectiveCost(shownCard)} de energía`,
    shown.targets.some(t => t.cloakSpent > 0) && 'Gasta camuflaje enemigo',
    shown.result === 'VICTORY' ? 'Gana el combate' : shown.kills > 0 && (shown.kills === 1 ? 'Elimina a un enemigo' : `Elimina a ${shown.kills} enemigos`),
    shown.resonanceActivations.length > 0 && [...new Set(shown.resonanceActivations.map(k => implants.find(i => i.id === k.split(':')[0])?.name).filter(Boolean))].join(', ')
  ].filter(Boolean) as string[] : [];

  return (
    <div ref={root} className={`screen combat sector-${currentSectorId} ${currentEncounter?.tier === 'BOSS' ? 'boss-fight' : ''} ${isPlayerTurn ? 'my-turn' : 'their-turn'} ${aiming ? 'aiming' : ''}`}
      onPointerDown={e => { if (armedId && !(e.target as HTMLElement).closest('.hc,[data-foe],.combat-hud')) setArmedId(null); }}>
      <div className="screen-bg"><ArtImage sources={sectorBackdrop(currentSectorId)} alt="" lazy={false} /></div>
      <div className="screen-shade combat-shade" />
      <div className="fog" aria-hidden="true" />

      <header className="combat-bar">
        <div className="combat-place">
          <strong>{sectorPlace(currentSectorId)}</strong>
          <span>{dock ? 'Prólogo' : `Planta ${currentFloor}`} · Turno {state.turnNumber}</span>
        </div>
        <div className="combat-tools">
          <RuleChips sectorId={currentSectorId} toAlarm={isCombatOver ? null : engine.turnsToAlarm()} />
          {exposure > 0 && <span className="res lv" tabIndex={0} data-tip={`Contacto con el Vacío ${exposure} de 3|${EXPOSURE_COSTS.slice(1, exposure + 1).join(' ')}`}><Orbit />{exposure}</span>}
          <span className="res cr" data-tip="Créditos|Se gastan en la forja y en algunos encuentros."><Coins />{credits}</span>
          <span className="res lv hide-s" data-tip="Nivel|Al subir de nivel eliges un talento."><Star />{level}</span>
          <button className="icon-btn" onClick={openDeckModal} aria-label="Ver el mazo" data-tip="Mazo"><Layers /></button>
          <button className="icon-btn" onClick={openImplantsModal} aria-label="Ver implantes y talentos" data-tip="Implantes y talentos"><Cpu />{implants.length > 0 && <span className="num">{implants.length}</span>}</button>
          <button className="icon-btn hide-s" onClick={() => setShowLog(true)} aria-label="Registro del combate" data-tip="Registro del combate"><ScrollText /></button>
          <button className="icon-btn hide-s" onClick={toggleMute} aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}>{isMuted ? <VolumeX /> : <Volume2 />}</button>
          <button className="icon-btn" onClick={openSettingsDialog} aria-label="Ajustes"><SlidersHorizontal /></button>
        </div>
      </header>

      <section className="stage" aria-label="Campo de batalla">
        <PlayerFigure hp={state.playerHp} maxHp={state.playerMaxHp} shield={state.playerShield} statuses={state.playerStatuses} deployables={state.deployables} echoes={(state.echoes ?? []).map(e => e.card)} characterClass={state.characterClass}
          incoming={hasIncoming ? incoming : 0} hasIncoming={hasIncoming} cardHp={shown?.hpDelta ?? 0} cardShield={shown?.shieldDelta ?? 0} />
        <div className="foes" style={{ '--count': Math.max(1, actors.length) } as React.CSSProperties}>
          {actors.map(({ enemy, dying }, i) => {
            const at = enemies.findIndex(e => e.instanceId === enemy.instanceId);
            return (
              <EnemyFigure key={enemy.instanceId} enemy={enemy} dying={dying} index={i} targeted={!dying && enemies.length > 1 && selectedTargetId === enemy.instanceId}
                targetable={aiming && !dying} preview={intents.find(p => p.instanceId === enemy.instanceId)} predicted={!dying && shown ? shown.targets[at] : undefined}
                onPick={() => { if (armed) attempt(armed.id, enemy.instanceId); else selectTarget(enemy.instanceId); }}
                onInspect={() => setDossier(enemy.instanceId)} onHover={inside => { if (armed) setFoeId(inside ? enemy.instanceId : null); }} />
            );
          })}
        </div>
      </section>

      <ParticleCanvas />
      <div className="hurt-veil" aria-hidden="true" />

      <div className="hint" aria-live="polite">
        {interactive && shownCard && (armed || dragId || effects.length > 0) && <p key={shownCard.id}>
          {effects.length > 0 ? effects.join('. ') : aiming ? 'Elige un objetivo' : dragId ? 'Suéltala en el campo' : 'Pulsa otra vez para jugarla'}
        </p>}
      </div>

      <footer className="combat-hud">
        <div className="hud-left">
          <div className="orb" style={{ '--e': ENERGY_COLOR[state.primaryEnergyType] } as React.CSSProperties} data-coach="energy" data-tip="Energía|Se gasta al jugar cartas y vuelve completa en cada turno." aria-label={`Energía ${state.energy} de ${state.maxEnergy}`}>
            <b className="num" key={state.energy}>{state.energy}</b><small className="num">/{state.maxEnergy}</small>
          </div>
          <WeaponButton weapon={state.weapon} ready={engine.canUseWeapon()} onUse={weapon} />
          <button className="pile draw" onClick={openDeckModal} data-tip={`Mazo de robo|Quedan ${state.drawPile.length} cartas por robar.`}><i /><span className="num">{state.drawPile.length}</span></button>
        </div>
        <HandView hand={hand} armedId={armed?.id ?? null} live={previews.live} interactive={interactive} canPlay={c => engine.canPlayCard(c)} costOf={c => engine.getCardEffectiveCost(c)}
          onTap={tap} onDrop={attempt} onRefuse={refuse} onRelease={release} onFocusCard={setFocusId} onAim={setFoeId} onDragState={setDragId} />
        <div className="hud-right">
          <button className={`end-turn ${interactive && !canAct ? 'done' : ''}`} onClick={finish} disabled={!interactive} data-coach="end">
            {isPlayerTurn || isCombatOver ? 'Terminar turno' : 'Turno enemigo'}<kbd>E</kbd>
          </button>
          <button className="pile discard" onClick={() => setShowLog(true)} data-tip={`Descarte|${state.discardPile.length} cartas descartadas y ${state.exhaustPile.length} purgadas. Pulsa para ver el registro.`}><i /><span className="num">{state.discardPile.length}</span></button>
        </div>
      </footer>

      {!isCombatOver && !intro && <div key={`${state.turnNumber}-${isPlayerTurn}`} className={`turn-flash ${isPlayerTurn ? 'mine' : 'theirs'}`} aria-hidden="true">{isPlayerTurn ? 'Tu turno' : 'Turno enemigo'}</div>}
      {notice && <div key={notice.key} className={`notice ${notice.tone ?? ''}`} role="status">{notice.tone === 'void' && <Sparkles />}{notice.text}</div>}
      {phaseName && <div className="phase-flash" role="status">{phaseName}</div>}
      {coach && !intro && <Coach key={`${state.seed}-${dockRetries}`} script={guideFor(currentSectorId, currentFloor)} voiced={dock} onDone={endCoach} onSkip={() => setPreferences({ tutorialSeen: true })}
        view={{ state, intents: engine.getIntentPreviews(), canPlay: c => engine.canPlayCard(c), weaponReady: engine.canUseWeapon() }} />}

      {lethal && (
        <div className="veil" role="alertdialog" aria-modal="true" aria-label="Carta letal">
          <div className="sheet narrow frame ask"><h2>Esta carta te mata</h2><p className="soft">Su coste en HP supera la vida que te queda. Si la juegas, la incursión termina aquí.</p>
            <div className="row"><button className="btn-ghost" autoFocus onClick={() => setLethal(null)}>No jugarla</button><button className="btn danger" onClick={() => commit(lethal.cardId, lethal.targetId)}>Jugarla igualmente</button></div></div>
        </div>
      )}
      {dossierEnemy && <EnemyDossier enemy={dossierEnemy} preview={intents.find(p => p.instanceId === dossierEnemy.instanceId)} onClose={() => setDossier(null)} />}
      {showLog && (
        <div className="veil" role="dialog" aria-modal="true" aria-label="Registro del combate" onClick={e => { if (e.target === e.currentTarget) setShowLog(false); }}>
          <div className="sheet narrow frame"><header className="sheet-head"><h2>Registro del combate</h2><button className="icon-btn" onClick={() => setShowLog(false)} aria-label="Cerrar"><X /></button></header>
            <ol className="sheet-body log">{state.combatLog.map((line, i) => <li key={state.combatLog.length - i} className={line.startsWith('---') || line.startsWith('###') ? 'mark' : ''}>{line.replace(/^[-#]+ | [-#]+$/g, '')}</li>)}</ol></div>
        </div>
      )}
      {intro && (
        <div className="boss-intro" onPointerDown={() => setIntro(null)} role="dialog" aria-label={`${intro.name}, jefe del sector`}>
          <ArtImage sources={sectorBackdrop(currentSectorId)} alt="" lazy={false} className="boss-intro-bg" />
          {enemyCutout(intro.id) ? <img className="boss-intro-fig" src={enemyCutout(intro.id)} alt="" /> : <ArtImage sources={enemyArt(intro.id)} alt="" lazy={false} className="boss-intro-fig framed" />}
          <div className="boss-intro-text"><h2>{intro.name}</h2><p>{intro.title.split(' — ').pop()}</p>{intro.quote && <blockquote>«{intro.quote}»</blockquote>}</div>
        </div>
      )}
      {won && showSpoils && (
        <div className="veil spoils" role="dialog" aria-modal="true" aria-label="Combate ganado">
          <div className="spoils-in"><h2>Combate ganado</h2><p>{currentEncounter?.name}</p>
            {dock ? <p className="spoils-dock">En el muelle no hay botín que contar. Lo que aprendas te lo llevas.</p> : <div className="spoils-row"><span className="res cr"><Coins />+{wonCredits}</span><span className="res lv"><Star />+{wonXp} de experiencia</span></div>}
            <button className="btn big" autoFocus onClick={proceedAfterCombat}>{dock ? 'Seguir' : 'Reclamar botín'}</button>{dock && <button className="link-btn" onClick={skipPrologue}>Saltar el resto del prólogo</button>}</div>
        </div>
      )}
    </div>
  );
};
