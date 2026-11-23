import React from 'react';
import { useGame } from '../../engine/GameContext';
import type { CombatEngine } from '../../engine/CombatEngine';
import { EnemyView } from './EnemyView';
import { TacticalBrief } from './TacticalBrief';
import { PlayerRig } from './PlayerRig';
import { HandView, HandCardLivePreview } from './HandView';
import { ParticleCanvas } from './ParticleCanvas';
import { SectorBackdrop } from '../common/SectorBackdrop';
import { ArtImage } from '../common/ArtImage';
import { openSettingsDialog } from '../common/Settings';
import { bossScene } from '../../art/artPaths';
import { SoundFX } from '../../audio/SoundFX';
import { Enemy } from '../../types/game';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { EXPOSURE_COSTS } from '../../data/resonances';
import {
  Coins,
  Layers,
  Cpu,
  Volume2,
  VolumeX,
  ChevronRight,
  Trophy,
  ScrollText,
  Star,
  Skull,
  MessageSquareQuote,
  SlidersHorizontal,
  Sparkles
} from 'lucide-react';

/** SPEC-v4 §6: the boss intro holds for 1.6 s unless the player taps through. */
const BOSS_INTRO_MS = 1600;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const CombatScreen: React.FC = () => {
  const [showLogModal, setShowLogModal] = React.useState(false);
  const [armedId, setArmedId] = React.useState<string | null>(null);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const [resonanceCallout, setResonanceCallout] = React.useState<string | null>(null);
  const [showGuide, setShowGuide] = React.useState(!getPreferences().tutorialSeen);
  const [quickPlay, setQuickPlay] = React.useState(getPreferences().quickPlay);
  React.useEffect(() => {
    const sync = () => {
      const p = getPreferences();
      setShowGuide(!p.tutorialSeen);
      setQuickPlay(p.quickPlay);
    };
    window.addEventListener('voidcaster:preferences', sync);
    return () => window.removeEventListener('voidcaster:preferences', sync);
  }, []);
  const {
    combatState,
    combatEngine,
    currentSectorId,
    currentFloor,
    currentEncounter,
    combatRewards,
    credits,
    implants,
    talents,
    level,
    selectTarget,
    playCard,
    useWeapon,
    endTurn,
    proceedAfterCombat,
    openDeckModal,
    openImplantsModal,
    isMuted,
    toggleMute
  } = useGame();

  // ---- Boss intro (SPEC-v4 §6) --------------------------------------------
  // Purely visual: it never blocks the engine, it just covers the screen for a
  // moment when a BOSS encounter opens (turn 1, nothing played yet).
  const [bossIntro, setBossIntro] = React.useState<Enemy | null>(null);
  const introShownFor = React.useRef<string | null>(null);
  const reducedMotion = React.useMemo(prefersReducedMotion, []);

  const introKey =
    currentEncounter?.tier === 'BOSS' && combatState && combatState.turnNumber === 1
      ? `${currentEncounter.id}#${combatState.seed}`
      : null;
  const combatFresh = !!combatState && combatState.cardsPlayedThisTurn === 0 && !combatState.isCombatOver;
  const bossEnemy = combatState?.enemies.find((e) => e.isBoss) || combatState?.enemies[0] || null;

  // Trigger: once per boss encounter (the ref survives StrictMode's double
  // invocation, so the sting never plays twice).
  React.useEffect(() => {
    if (!introKey || !combatFresh || !bossEnemy) return;
    if (introShownFor.current === introKey) return;
    introShownFor.current = introKey;

    setBossIntro(bossEnemy);
    SoundFX.bossIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introKey, combatFresh]);

  // Auto-dismiss: keyed on the overlay itself so a re-run (StrictMode, or any
  // re-render) reschedules the timer instead of cancelling it for good.
  React.useEffect(() => {
    if (!bossIntro) return;
    const timer = setTimeout(() => setBossIntro(null), BOSS_INTRO_MS);
    return () => clearTimeout(timer);
  }, [bossIntro]);

  // Detect Void Resonance activations to display a crisp callout toast & audio cue.
  const prevResonanceRef = React.useRef<Record<string, number>>({});
  React.useEffect(() => {
    const counts = combatState?.resonanceCounts ?? {};
    const triggered: string[] = [];
    for (const [key, count] of Object.entries(counts)) {
      if (count > (prevResonanceRef.current[key] ?? 0)) {
        const deviceId = key.split(':')[0];
        const found = implants.find(i => i.id === deviceId);
        if (found && !triggered.includes(found.name)) triggered.push(found.name);
      }
    }
    prevResonanceRef.current = { ...counts };
    if (triggered.length > 0) {
      setResonanceCallout(`Resonancia activada: ${triggered.join(' · ')}`);
      SoundFX.resonanceTrigger();
      const timer = setTimeout(() => setResonanceCallout(null), 2200);
      return () => clearTimeout(timer);
    }
  }, [combatState?.resonanceCounts, implants]);

  // Pure live previews for every playable card in hand (guarantees card numbers === execution).
  const liveHandPreviews = React.useMemo(() => {
    type CardPreviewResult = ReturnType<CombatEngine['previewCard']>;
    if (!combatState || !combatEngine || !combatState.isPlayerTurn || combatState.isCombatOver) {
      return { byId: {} as Record<string, CardPreviewResult>, summary: {} as Record<string, HandCardLivePreview> };
    }
    const byId: Record<string, CardPreviewResult> = {};
    const summary: Record<string, HandCardLivePreview> = {};
    const targetName = combatState.enemies.find(e => e.instanceId === combatState.selectedTargetId)?.name;

    for (const card of combatState.hand) {
      if (!combatEngine.canPlayCard(card)) continue;
      const pv = combatEngine.previewCard(card.id, combatState.selectedTargetId ?? undefined);
      byId[card.id] = pv;
      let predictedDamage: number | null = null;
      if (card.damage) {
        if (card.target === 'ALL_ENEMIES') {
          predictedDamage = pv.targets.reduce((sum, t) => sum + Math.max(0, t.hpLoss + t.shieldLoss), 0);
        } else {
          const hitTarget = pv.targets.find(t => t.name === targetName) ?? pv.targets[0];
          predictedDamage = hitTarget ? Math.max(0, hitTarget.hpLoss + hitTarget.shieldLoss) : null;
        }
      }
      summary[card.id] = {
        predictedDamage,
        predictedShield: card.shield ? Math.max(0, pv.shieldDelta) : null,
        triggersResonance: pv.resonanceActivations.length > 0,
        isLethal: pv.result === 'DEFEAT'
      };
    }
    return { byId, summary };
  }, [combatState, combatEngine]);

  const executeCardNow = React.useCallback((cardId: string) => {
    if (!combatState) return;
    playCard(cardId, combatState.selectedTargetId ?? undefined);
    setArmedId(null);
    setHoveredId(null);
  }, [combatState, playCard]);

  const handleCardSelect = React.useCallback((cardId: string) => {
    if (!combatState || !combatEngine) return;
    const card = combatState.hand.find(c => c.id === cardId);
    if (!card || !combatEngine.canPlayCard(card)) return;
    const preview = liveHandPreviews.byId[cardId] ?? combatEngine.previewCard(cardId, combatState.selectedTargetId ?? undefined);
    const isLethal = preview.result === 'DEFEAT';

    // Second click on an already-armed non-lethal card executes immediately;
    // Quick Play executes non-lethal cards on the first click while hover previews.
    if (!isLethal && (armedId === cardId || quickPlay)) {
      executeCardNow(cardId);
      return;
    }
    setArmedId(cardId);
  }, [armedId, combatEngine, combatState, executeCardNow, liveHandPreviews.byId, quickPlay]);

  // Keyboard shortcuts for snappy desktop play (ignored when typing in inputs or dialogs).
  React.useEffect(() => {
    if (!combatState || !combatEngine || combatState.isCombatOver) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.querySelector('dialog[open]')) return;

      if (e.key === 'Escape') {
        if (showLogModal) { setShowLogModal(false); return; }
        if (bossIntro) { setBossIntro(null); return; }
        if (armedId) { setArmedId(null); return; }
      }
      if (showLogModal || bossIntro || !combatState.isPlayerTurn) return;

      if (e.key >= '1' && e.key <= '9') {
        const card = combatState.hand[Number(e.key) - 1];
        if (card && combatEngine.canPlayCard(card)) {
          e.preventDefault();
          handleCardSelect(card.id);
        }
        return;
      }
      if (e.key === 'Enter' && armedId) {
        const activeEl = document.activeElement as HTMLElement | null;
        if (!activeEl || activeEl === document.body) {
          e.preventDefault();
          executeCardNow(armedId);
        }
        return;
      }
      if ((e.key === 'q' || e.key === 'Q') && combatState.enemies.length > 1) {
        e.preventDefault();
        const idx = combatState.enemies.findIndex(en => en.instanceId === combatState.selectedTargetId);
        const next = combatState.enemies[(idx + 1) % combatState.enemies.length];
        if (next) selectTarget(next.instanceId);
        return;
      }
      if ((e.key === 'w' || e.key === 'W') && combatEngine.canUseWeapon()) {
        e.preventDefault();
        useWeapon();
        return;
      }
      if ((e.key === 'e' || e.key === 'E') && !armedId) {
        e.preventDefault();
        endTurn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [armedId, bossIntro, combatEngine, combatState, endTurn, executeCardNow, handleCardSelect, selectTarget, showLogModal, useWeapon]);

  if (!combatState || !combatEngine) {
    return <div className="text-center p-8 font-mono">Cargando combate...</div>;
  }

  const {
    isPlayerTurn,
    turnNumber,
    playerHp,
    playerMaxHp,
    playerShield,
    playerStatuses,
    energy,
    maxEnergy,
    primaryEnergyType,
    hand,
    drawPile,
    discardPile,
    exhaustPile,
    enemies,
    defeatedEnemies,
    selectedTargetId,
    weapon,
    combatLog,
    isCombatOver,
    result,
    creditsGained
  } = combatState;

  const canUseWeapon = combatEngine.canUseWeapon();
  const armedCard = hand.find(c => c.id === armedId && combatEngine.canPlayCard(c));
  const hoveredCard = !armedCard && quickPlay ? hand.find(c => c.id === hoveredId && combatEngine.canPlayCard(c)) : undefined;
  const previewedCard = armedCard ?? hoveredCard;
  const actionPreview = previewedCard
    ? (liveHandPreviews.byId[previewedCard.id] ?? combatEngine.previewCard(previewedCard.id, selectedTargetId ?? undefined))
    : null;
  const compactEnemies = enemies.length > 1;

  // Sequential forecast: cloak and shield are consumed in enemy action order, so
  // two attackers no longer both claim the same CLOAK stack / shield points.
  const intentPreviews = combatEngine.getIntentPreviews();
  const previewFor = (enemy: Enemy) =>
    intentPreviews.find((p) => p.instanceId === enemy.instanceId) ??
    combatEngine.getIntentPreview(enemy);
  const incomingHpLoss = intentPreviews.reduce((sum, p) => sum + (p.type === 'ATTACK' ? p.hpLoss : 0), 0);
  const hasIncomingAttack = intentPreviews.some(p => p.type === 'ATTACK');

  // Victory summary: the context computes the exact award (encounter rewards +
  // credits looted in combat, BONUS_CREDITS applied) the moment combat is won.
  // The defeated-enemy sum is only a fallback if that value is not available.
  const rewardEnemies = (defeatedEnemies || []).filter((e) => !e.isSummon);
  const fallbackCredits =
    rewardEnemies.reduce((sum, e) => sum + (e.rewards?.credits || 0), 0) + (creditsGained || 0);
  const fallbackXp = rewardEnemies.reduce((sum, e) => sum + (e.rewards?.xp || 0), 0);
  const totalCreditsWon = combatRewards?.credits ?? fallbackCredits;
  const encounterXp = combatRewards?.xp ?? fallbackXp;

  const encounterTierLabel =
    currentEncounter?.tier === 'BOSS'
      ? 'JEFE'
      : currentEncounter?.tier === 'ELITE'
        ? 'ÉLITE'
        : null;

  return (
    <div
      // 100dvh keeps the hand pinned to the bottom on mobile; min-height (not a
      // fixed height) means shorter viewports scroll instead of clipping the hand.
      style={{ minHeight: '100dvh' }}
      className="relative w-full min-h-screen bg-[#06080e] flex flex-col overflow-x-hidden"
    >
      {/* Thematic Act/Sector Backdrop */}
      <SectorBackdrop sectorId={currentSectorId} voidExposure={combatState.voidExposure ?? 0} />

      {/* FX Particle Canvas */}
      <ParticleCanvas />

      {/* Top Telemetry Header Bar */}
      <header className="relative z-20 shrink-0 w-full max-w-5xl mx-auto px-1.5 sm:px-4 py-1 flex items-center justify-between gap-1 sm:gap-2 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        {/* Sector & Floor Indicator */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 shrink">
          <span className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-bold tracking-wider whitespace-nowrap">
            S{currentSectorId}:F{currentFloor}
          </span>
          <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
            <span className="hidden sm:inline">TURNO </span>
            <span className="sm:hidden">T</span>
            {turnNumber}
          </span>
          {encounterTierLabel && (
            <span
              className={`px-1 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider border whitespace-nowrap ${
                currentEncounter?.tier === 'BOSS'
                  ? 'bg-rose-950/80 border-rose-500/60 text-rose-300'
                  : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
              }`}
            >
              {encounterTierLabel}
            </span>
          )}
        </div>

        {/* Status Tools: Level, Credits, Log, Implants, Deck, Mute, Settings */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div
            className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-1 rounded bg-violet-950/60 border border-violet-500/40 text-violet-200 text-[9.5px] sm:text-[10px] font-mono font-bold"
            title={`Nivel de operativo: ${level}`}
          >
            <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-violet-300" />
            <span>Nv.{level}</span>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-1 rounded bg-amber-950/50 border border-amber-500/40 text-amber-300 text-[9.5px] sm:text-[10px] font-mono font-bold">
            <Coins className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400" />
            <span>{credits}</span>
          </div>

          <button
            onClick={() => setShowLogModal(true)}
            aria-label="Ver registro de combate"
            className="flex items-center justify-center min-w-[34px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] px-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[10px] font-mono text-slate-300 transition"
            title="Ver registro de combate"
          >
            <ScrollText className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <button
            onClick={openImplantsModal}
            aria-label="Ver implantes y talentos"
            className="flex items-center justify-center gap-0.5 min-w-[38px] min-h-[36px] sm:min-w-[36px] sm:min-h-[32px] px-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[10px] font-mono text-slate-300 transition"
            title="Ver implantes y talentos"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[9.5px] text-cyan-400 font-bold">{implants.length}</span>
          </button>

          <button
            onClick={openDeckModal}
            aria-label="Ver cartas del mazo"
            className="flex items-center justify-center min-w-[34px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] px-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[10px] font-mono text-slate-300 transition"
            title="Ver cartas del mazo"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <button
            onClick={toggleMute}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
            className="flex items-center justify-center min-w-[34px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] rounded bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-100 transition"
            title={isMuted ? 'Activar sonido' : 'Silenciar'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
          </button>

          <button
            onClick={openSettingsDialog}
            aria-label="Ajustes de audio y accesibilidad"
            className="flex items-center justify-center min-w-[34px] min-h-[36px] sm:min-w-[32px] sm:min-h-[32px] px-1 rounded bg-slate-900 border border-slate-700 hover:border-teal-400 text-slate-300 hover:text-teal-200 transition"
            title="Ajustes (audio, velocidad, ejecución rápida)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Small flexible gap so a single enemy is not glued to the header.
          Collapses to 0 on short viewports before anything is clipped. */}
      <div className="relative z-0 flex-[0.4] min-h-0" />

      {/* Enemy row — never scrolls vertically, up to 3 enemies side by side */}
      <section className="relative z-10 shrink-0 w-full max-w-2xl mx-auto px-1.5 pt-2">
        <div
          className={`flex items-start justify-center gap-1.5 ${
            compactEnemies ? 'flex-nowrap' : ''
          }`}
        >
          {enemies.map((enemy) => (
            <div
              key={enemy.instanceId}
              className={compactEnemies ? 'flex-1 min-w-0 max-w-[190px]' : 'w-full max-w-[280px]'}
            >
              <EnemyView
                enemy={enemy}
                isTargeted={selectedTargetId === enemy.instanceId}
                onSelect={() => selectTarget(enemy.instanceId)}
                preview={previewFor(enemy)}
                compact={compactEnemies}
              />
            </div>
          ))}
        </div>
      </section>

      {!isCombatOver && <TacticalBrief enemies={enemies} />}

      {/* Void Resonance activation callout toast */}
      {resonanceCallout && (
        <div className="relative z-30 shrink-0 mt-1 w-full max-w-md mx-auto px-3 pointer-events-none">
          <div className="resonance-banner px-3 py-1 rounded-lg bg-purple-950/90 border border-purple-400/80 shadow-[0_0_20px_rgba(168,85,247,0.45)] text-[11px] font-mono font-bold text-purple-200 flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span className="truncate">{resonanceCallout}</span>
          </div>
        </div>
      )}

      {/* Dynamic Combat Log Toast Banner */}
      {combatLog.length > 0 && (
        <div
          onClick={() => setShowLogModal(true)}
          className="relative z-10 shrink-0 mt-1 w-full max-w-md mx-auto px-3 cursor-pointer"
          title="Clic para ver historial completo de combate"
        >
          <div className="px-2 py-0.5 rounded-lg bg-slate-950/80 border border-slate-800/80 shadow text-[11px] font-mono text-cyan-300/90 truncate flex items-center justify-center gap-1.5 hover:border-cyan-500/50 transition">
            <ScrollText className="w-3 h-3 text-cyan-400 shrink-0" />
            <span className="truncate">{combatLog[0]}</span>
          </div>
        </div>
      )}

      {/* Flexible spacer so the hand always sits at the bottom of the viewport */}
      <div className="relative z-0 flex-1 min-h-0" />

      {/* Bottom Area: End Turn, Player Rig, Hand */}
      <footer className="relative z-20 shrink-0 w-full flex flex-col items-center">
        {showGuide && (
          <aside className="tactical-guide">
            <div className="flex items-center justify-between gap-2">
              <strong>Antes de abrir fuego</strong>
              <button className="quiet-button" onClick={() => { setShowGuide(false); setPreferences({ tutorialSeen: true }); }}>
                Entendido · ocultar
              </button>
            </div>
            <p>1. Fija un objetivo y lee su intención. 2. Haz clic en una carta para previsualizar y vuelve a pulsar (o <b>Ejecutar carta</b>) para disparar. 3. El escudo expira al empezar tu turno; Camuflaje esquiva golpes.</p>
          </aside>
        )}
        {(combatState.voidExposure ?? 0) > 0 && (
          <details className="contact-details w-full max-w-3xl px-3">
            <summary>Contacto {combatState.voidExposure}/3 · amenazas activas</summary>
            {EXPOSURE_COSTS.slice(1, (combatState.voidExposure ?? 0) + 1).map(t => <p key={t}>{t}</p>)}
          </details>
        )}
        {previewedCard && actionPreview && (
          <section className="action-preview" aria-live="polite">
            <div className="action-preview-head">
              <h3>
                {previewedCard.name} → {previewedCard.target === 'SELF' ? 'Tus sistemas' : previewedCard.target === 'ALL_ENEMIES' ? 'Todos los enemigos' : enemies.find(e => e.instanceId === selectedTargetId)?.name}
              </h3>
              {armedCard ? (
                <div className="action-buttons">
                  <button
                    autoFocus
                    className="signal-button"
                    onClick={() => executeCardNow(armedCard.id)}
                  >
                    Ejecutar carta
                  </button>
                  <button className="quiet-button" onClick={() => setArmedId(null)}>
                    Cancelar
                  </button>
                </div>
              ) : (
                <span className="text-[10px] font-mono text-teal-300/90">Modo rápido · clic para ejecutar</span>
              )}
            </div>
            <div className="action-preview-pills">
              <span className="action-preview-pill">
                Energía {actionPreview.energyDelta > 0 ? '+' : ''}{actionPreview.energyDelta}
              </span>
              {actionPreview.hpDelta !== 0 && (
                <span className={`action-preview-pill ${actionPreview.hpDelta < 0 ? 'dmg' : 'kill'}`}>
                  HP {actionPreview.hpDelta > 0 ? '+' : ''}{actionPreview.hpDelta}
                </span>
              )}
              {actionPreview.shieldDelta !== 0 && (
                <span className="action-preview-pill">
                  Escudo {actionPreview.shieldDelta > 0 ? '+' : ''}{actionPreview.shieldDelta}
                </span>
              )}
              {actionPreview.targets
                .filter(t => t.hpLoss || t.shieldLoss || t.cloakSpent)
                .map((t, i) => (
                  <span key={i} className="action-preview-pill dmg">
                    {t.name}: {t.hpLoss >= 0 ? `-${t.hpLoss} HP` : `+${-t.hpLoss} HP`}
                    {t.shieldLoss ? ` · -${Math.abs(t.shieldLoss)} Esc` : ''}
                    {t.cloakSpent ? ` · -${Math.abs(t.cloakSpent)} Cam` : ''}
                  </span>
                ))}
              {!!actionPreview.resonanceActivations.length && (
                <span className="action-preview-pill res">
                  ✦ {[...new Set(actionPreview.resonanceActivations.map(key => implants.find(i => i.id === key.split(':')[0])?.name).filter(Boolean))].join(', ')}
                </span>
              )}
              {actionPreview.result === 'VICTORY' && (
                <span className="action-preview-pill kill">Despeja el encuentro</span>
              )}
              {actionPreview.result !== 'VICTORY' && actionPreview.kills > 0 && (
                <span className="action-preview-pill kill">{actionPreview.kills} baja(s)</span>
              )}
            </div>
            {actionPreview.result === 'DEFEAT' && (
              <p className="lethal">Este coste es letal: perderás la incursión. Confirma con «Ejecutar carta».</p>
            )}
          </section>
        )}
        <div className="w-full max-w-3xl flex justify-between items-center px-3 mb-1">
          <span className="hidden sm:inline text-[10px] font-mono text-slate-500">
            Atajos: [1-9] carta · [Q] objetivo · [W] arma · [E] fin turno
          </span>
          <button
            onClick={isPlayerTurn && !isCombatOver ? endTurn : undefined}
            disabled={!isPlayerTurn || isCombatOver}
            className={`ml-auto px-4 min-h-[38px] rounded-xl font-mono text-xs font-bold tracking-wider transition-all duration-200 border flex items-center gap-1.5 shadow-lg ${
              isPlayerTurn && !isCombatOver
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.4)] cursor-pointer active:scale-95'
                : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>{isPlayerTurn ? 'FIN TURNO' : 'TURNO ENEMIGO...'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <PlayerRig
          hp={playerHp}
          maxHp={playerMaxHp}
          shield={playerShield}
          energy={energy}
          maxEnergy={maxEnergy}
          primaryEnergy={primaryEnergyType}
          weapon={weapon}
          statuses={playerStatuses}
          canUseWeapon={canUseWeapon}
          onUseWeapon={() => useWeapon()}
          talentCount={talents.length}
          onShowTalents={openImplantsModal}
          deployables={combatState.deployables}
          characterClass={combatState.characterClass}
          incomingHpLoss={incomingHpLoss}
          hasIncomingAttack={hasIncomingAttack}
        />

        <HandView
          hand={hand}
          energy={energy}
          drawCount={drawPile.length}
          discardCount={discardPile.length}
          exhaustCount={exhaustPile.length}
          armedId={armedId}
          cardPreviews={liveHandPreviews.summary}
          canPlayCard={(card) => combatEngine.canPlayCard(card)}
          getCardEffectiveCost={(card) => combatEngine.getCardEffectiveCost(card)}
          onPlayCard={handleCardSelect}
          onHoverCard={setHoveredId}
        />
      </footer>

      {/* Combat Log Modal (newest entries first) */}
      {showLogModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Registro táctico de combate"
          onClick={e => { if (e.target === e.currentTarget) setShowLogModal(false); }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg bg-slate-950 border border-cyan-500/60 rounded-2xl p-4 shadow-2xl flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-cyan-400" />
                <h3 className="font-cyber text-sm text-slate-100 font-bold tracking-wider">
                  REGISTRO TÁCTICO DE COMBATE
                </h3>
              </div>
              <button
                onClick={() => setShowLogModal(false)}
                className="text-slate-400 hover:text-white font-mono text-sm px-2 py-0.5 rounded bg-slate-900 border border-slate-700"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-xs pr-1">
              {combatLog.map((log, idx) => (
                <div
                  key={idx}
                  className={`px-2 py-1 rounded border ${
                    idx === 0
                      ? 'bg-cyan-950/40 border-cyan-700/60 text-cyan-200'
                      : 'bg-slate-900/80 border-slate-800/80 text-slate-300'
                  }`}
                >
                  {log}
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowLogModal(false)}
              className="mt-3 w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs rounded-xl transition"
            >
              Cerrar Registro
            </button>
          </div>
        </div>
      )}

      {/* Boss Introduction Overlay (tap to skip) */}
      {bossIntro && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Saltar introducción del jefe"
          onClick={() => setBossIntro(null)}
          onKeyDown={() => setBossIntro(null)}
          className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/95 backdrop-blur-sm p-5 cursor-pointer select-none ${
            reducedMotion ? '' : 'animate-in fade-in duration-200'
          }`}
        >
          <div className="w-full max-w-md text-center">
            <ArtImage
              sources={bossScene(bossIntro.id)}
              alt={bossIntro.name}
              lazy={false}
              className="w-full aspect-video object-cover rounded-2xl border-2 border-rose-500/70 shadow-[0_0_45px_rgba(244,63,94,0.35)]"
              fallback={
                <div className="w-full aspect-video rounded-2xl border-2 border-rose-500/50 bg-gradient-to-br from-rose-950/80 via-slate-950 to-black shadow-[0_0_45px_rgba(244,63,94,0.25)] flex items-center justify-center">
                  <Skull className={`w-16 h-16 text-rose-500/80 ${reducedMotion ? '' : 'animate-pulse'}`} />
                </div>
              }
            />

            <div className="mt-4">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-500/70 text-rose-300 font-mono text-[10px] font-bold tracking-widest uppercase">
                Amenaza de nivel jefe
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-black font-cyber text-slate-100 tracking-wider">
                {bossIntro.name}
              </h2>
              <p className="text-xs font-mono text-rose-300/90 mt-1">{bossIntro.title}</p>

              {bossIntro.quote && (
                <p className="mt-3 text-xs sm:text-sm font-mono italic text-slate-300 flex items-start justify-center gap-2">
                  <MessageSquareQuote className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>"{bossIntro.quote}"</span>
                </p>
              )}

              {!!bossIntro.phases?.length && (
                <p className="mt-3 text-[11px] font-mono text-slate-400">
                  {bossIntro.phases.length} fases de combate
                </p>
              )}

              <p className="mt-4 text-[10px] font-mono uppercase tracking-widest text-slate-500">
                Toca para continuar
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Combat Victory Modal Overlay */}
      {isCombatOver && result === 'VICTORY' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto bg-gradient-to-b from-slate-900 to-[#0b0f19] border-2 border-cyan-500/80 rounded-2xl p-5 shadow-[0_0_40px_rgba(0,240,255,0.3)] text-center">
            <div className="w-14 h-14 rounded-full bg-cyan-950 border border-cyan-400 flex items-center justify-center mx-auto mb-2 shadow-[0_0_20px_rgba(0,240,255,0.6)]">
              <Trophy className="w-7 h-7 text-cyan-300" />
            </div>
            <h2 className="text-lg font-bold font-cyber tracking-wider text-slate-100">
              ¡AMENAZA NEUTRALIZADA!
            </h2>
            <p className="text-[11px] font-mono text-slate-400 mt-1">
              {currentEncounter?.name || 'Encuentro'} despejado. Todos los sistemas estabilizados.
            </p>

            {/* Defeated enemies roster */}
            {(defeatedEnemies || []).length > 0 && (
              <div className="mt-3 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-left">
                <span className="text-[10px] uppercase font-mono text-slate-400 flex items-center gap-1 mb-1.5">
                  <Skull className="w-3 h-3 text-rose-500" />
                  Hostiles Eliminados ({defeatedEnemies.length})
                </span>
                <div className="flex flex-wrap gap-1">
                  {defeatedEnemies.map((e) => (
                    <span
                      key={e.instanceId}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                        e.isSummon
                          ? 'bg-violet-950/60 border-violet-600/50 text-violet-300'
                          : 'bg-slate-900 border-slate-700 text-slate-200'
                      }`}
                    >
                      {e.name}
                      {e.isSummon && <span className="ml-1 text-[8px] opacity-80">REFUERZO</span>}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="my-3 p-3 bg-slate-950/80 border border-slate-800 rounded-xl grid grid-cols-2 gap-2">
              <div className="text-center">
                <span className="text-[10px] uppercase font-mono text-slate-400 block">Créditos</span>
                <span className="text-base font-mono font-bold text-amber-400">+{totalCreditsWon}</span>
              </div>
              <div className="text-center">
                <span className="text-[10px] uppercase font-mono text-slate-400 block">Experiencia</span>
                <span className="text-base font-mono font-bold text-violet-300">+{encounterXp}</span>
              </div>
            </div>

            <button
              onClick={proceedAfterCombat}
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono font-bold text-sm tracking-wider shadow-[0_0_20px_rgba(0,240,255,0.4)] transition cursor-pointer active:scale-95"
            >
              RECLAMAR RECOMPENSAS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
