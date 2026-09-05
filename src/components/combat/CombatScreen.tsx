import React from 'react';
import { useGame } from '../../engine/GameContext';
import { EnemyView } from './EnemyView';
import { TacticalBrief } from './TacticalBrief';
import { PlayerRig } from './PlayerRig';
import { HandView } from './HandView';
import { ParticleCanvas } from './ParticleCanvas';
import { SectorBackdrop } from '../common/SectorBackdrop';
import { ArtImage } from '../common/ArtImage';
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
  MessageSquareQuote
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
  const [showGuide, setShowGuide] = React.useState(!getPreferences().tutorialSeen);
  React.useEffect(() => {
    const sync = () => setShowGuide(!getPreferences().tutorialSeen);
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
  const actionPreview = armedCard ? combatEngine.previewCard(armedCard.id, selectedTargetId ?? undefined) : null;
  const compactEnemies = enemies.length > 1;

  // Sequential forecast: cloak and shield are consumed in enemy action order, so
  // two attackers no longer both claim the same CLOAK stack / shield points.
  const intentPreviews = combatEngine.getIntentPreviews();
  const previewFor = (enemy: Enemy) =>
    intentPreviews.find((p) => p.instanceId === enemy.instanceId) ??
    combatEngine.getIntentPreview(enemy);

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
      <SectorBackdrop sectorId={currentSectorId} />

      {/* FX Particle Canvas */}
      <ParticleCanvas />

      {/* Top Telemetry Header Bar */}
      <header className="relative z-20 shrink-0 w-full max-w-4xl mx-auto px-2 sm:px-4 py-1 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        {/* Sector & Floor Indicator */}
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-bold tracking-wider whitespace-nowrap">
            S{currentSectorId}:F{currentFloor}
          </span>
          <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
            TURNO {turnNumber}
          </span>
          {encounterTierLabel && (
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider border whitespace-nowrap ${
                currentEncounter?.tier === 'BOSS'
                  ? 'bg-rose-950/80 border-rose-500/60 text-rose-300'
                  : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
              }`}
            >
              {encounterTierLabel}
            </span>
          )}
        </div>

        {/* Status Tools: Level, Credits, Log, Implants, Deck, Mute */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-950/60 border border-violet-500/40 text-violet-200 text-[10px] font-mono font-bold"
            title={`Nivel de operativo: ${level}`}
          >
            <Star className="w-3 h-3 text-violet-300" />
            <span>Nv.{level}</span>
          </div>

          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-950/50 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold">
            <Coins className="w-3 h-3 text-amber-400" />
            <span>{credits}</span>
          </div>

          <button
            onClick={() => setShowLogModal(true)}
            className="flex items-center gap-1 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[10px] font-mono text-slate-300 transition"
            title="Ver registro de combate"
          >
            <ScrollText className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <button
            onClick={openImplantsModal}
            aria-label="Ver implantes y talentos"
            className="flex items-center gap-0.5 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[10px] font-mono text-slate-300 transition"
            title="Ver implantes y talentos"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[9px] text-cyan-400">{implants.length}</span>
          </button>

          <button
            onClick={openDeckModal}
            className="flex items-center gap-1 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[10px] font-mono text-slate-300 transition"
            title="Ver cartas del mazo"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <button
            onClick={toggleMute}
            className="p-1 rounded bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-100 transition"
            title={isMuted ? 'Activar sonido' : 'Silenciar'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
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
        {showGuide && <aside className="tactical-guide"><strong>Antes de abrir fuego</strong><p>1. Selecciona un enemigo y lee su próxima intención.</p><p>2. Selecciona una carta: verás el resultado contra ese objetivo antes de ejecutarla.</p><p>3. El escudo normal expira al comenzar tu siguiente turno. Camuflaje esquiva impactos; Quemadura atraviesa escudo y Corrosión lo desgasta.</p><button className="quiet-button" onClick={() => { setShowGuide(false); setPreferences({ tutorialSeen: true }); }}>Entendido · ocultar guía</button></aside>}
        {(combatState.voidExposure ?? 0) > 0 && <details className="contact-details w-full max-w-2xl px-3"><summary>Contacto {combatState.voidExposure}/3 · amenazas activas</summary>{EXPOSURE_COSTS.slice(1, (combatState.voidExposure ?? 0) + 1).map(t => <p key={t}>{t}</p>)}</details>}
        {armedCard && actionPreview && <section className="action-preview" aria-live="polite"><h3>{armedCard.name} → {armedCard.target === 'SELF' ? 'Tus sistemas' : armedCard.target === 'ALL_ENEMIES' ? 'Todos los enemigos' : enemies.find(e => e.instanceId === selectedTargetId)?.name}</h3>
          <p>Energía {actionPreview.energyDelta > 0 ? '+' : ''}{actionPreview.energyDelta} · HP {actionPreview.hpDelta > 0 ? '+' : ''}{actionPreview.hpDelta} · escudo {actionPreview.shieldDelta > 0 ? '+' : ''}{actionPreview.shieldDelta}</p>
          {actionPreview.targets.filter(t => t.hpLoss || t.shieldLoss || t.cloakSpent).map((t, i) => <p key={i}>{t.name}: {t.hpLoss >= 0 ? `${t.hpLoss} HP de daño` : `${-t.hpLoss} HP recuperados`}{t.shieldLoss ? ` · ${Math.abs(t.shieldLoss)} escudo ${t.shieldLoss > 0 ? 'perdido' : 'ganado'}` : ''}{t.cloakSpent ? ` · ${Math.abs(t.cloakSpent)} Camuflaje ${t.cloakSpent > 0 ? 'consumido' : 'ganado'}` : ''}</p>)}
          <p>{armedCard.description}</p>
          {!!actionPreview.resonanceActivations.length && <p>Activará: {[...new Set(actionPreview.resonanceActivations.map(key => implants.find(i => i.id === key.split(':')[0])?.name).filter(Boolean))].join(', ')}.</p>}
          <p className={actionPreview.result === 'DEFEAT' ? 'lethal' : ''}>{actionPreview.result === 'DEFEAT' ? 'Este coste es letal: perderás la incursión.' : actionPreview.result === 'VICTORY' ? 'Esta acción despeja la zona.' : actionPreview.kills ? `${actionPreview.kills} enemigo(s) neutralizado(s).` : ''}</p>
          <div className="action-buttons"><button autoFocus className="signal-button" onClick={() => { playCard(armedCard.id, selectedTargetId ?? undefined); setArmedId(null); }}>Ejecutar carta</button><button className="quiet-button" onClick={() => setArmedId(null)}>Cancelar selección</button></div>
        </section>}
        <div className="w-full max-w-2xl flex justify-end px-3 mb-1">
          <button
            onClick={isPlayerTurn && !isCombatOver ? endTurn : undefined}
            disabled={!isPlayerTurn || isCombatOver}
            className={`px-4 min-h-[40px] rounded-xl font-mono text-xs font-bold tracking-wider transition-all duration-200 border flex items-center gap-1.5 shadow-lg ${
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
        />

        <HandView
          hand={hand}
          energy={energy}
          drawCount={drawPile.length}
          discardCount={discardPile.length}
          exhaustCount={exhaustPile.length}
          canPlayCard={(card) => combatEngine.canPlayCard(card)}
          getCardEffectiveCost={(card) => combatEngine.getCardEffectiveCost(card)}
          onPlayCard={setArmedId}
        />
      </footer>

      {/* Combat Log Modal (newest entries first) */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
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
