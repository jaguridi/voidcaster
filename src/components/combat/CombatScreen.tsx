import React from 'react';
import { useGame } from '../../engine/GameContext';
import { EnemyView } from './EnemyView';
import { PlayerRig } from './PlayerRig';
import { HandView } from './HandView';
import { ParticleCanvas } from './ParticleCanvas';
import { 
  Coins, 
  Layers, 
  Cpu, 
  Volume2, 
  VolumeX, 
  ChevronRight, 
  Trophy,
  ScrollText
} from 'lucide-react';

export const CombatScreen: React.FC = () => {
  const {
    combatState,
    combatEngine,
    currentSectorId,
    currentFloor,
    credits,
    implants,
    playCard,
    useWeapon,
    endTurn,
    proceedAfterCombat,
    openDeckModal,
    openImplantsModal,
    isMuted,
    toggleMute
  } = useGame();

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
    enemy,
    weapon,
    combatLog,
    isCombatOver,
    result
  } = combatState;

  const canUseWeapon = combatEngine.canUseWeapon();

  return (
    <div className="relative w-full min-h-screen bg-[#06080e] flex flex-col justify-between overflow-hidden">
      {/* Dynamic Background Grid & Ambient Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/20 via-slate-950/60 to-[#04060a] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b10_1px,transparent_1px),linear-gradient(to_bottom,#1e293b10_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* FX Particle Canvas */}
      <ParticleCanvas />

      {/* Top Telemetry Header Bar */}
      <header className="relative z-20 w-full max-w-4xl mx-auto px-4 py-2 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        {/* Sector & Floor Indicator */}
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold tracking-wider">
            SECTOR {currentSectorId} : PISO {currentFloor}
          </span>
          <span className="text-xs font-mono text-slate-400">
            TURNO {turnNumber}
          </span>
        </div>

        {/* Status Tools: Credits, Deck, Implants, Mute */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Credits */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/50 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{credits}</span>
          </div>

          {/* Implants Button */}
          <button
            onClick={openImplantsModal}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 transition"
            title="Ver implantes cibernéticos"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Implantes</span>
            <span className="text-[10px] text-cyan-400">({implants.length})</span>
          </button>

          {/* Deck Button */}
          <button
            onClick={openDeckModal}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 transition"
            title="Ver cartas del mazo"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Mazo</span>
          </button>

          {/* Mute Audio Button */}
          <button
            onClick={toggleMute}
            className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-100 transition"
            title={isMuted ? 'Activar sonido' : 'Silenciar'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>
        </div>
      </header>

      {/* Main Arena: Enemy View & Combat Log */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-start py-2 overflow-y-auto">
        {/* Enemy Zone */}
        <EnemyView enemy={enemy} />

        {/* Dynamic Combat Log Toast Banner */}
        {combatLog.length > 0 && (
          <div className="mt-3 max-w-md w-full px-4 text-center">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 shadow text-xs font-mono text-cyan-300/90 truncate flex items-center justify-center gap-2">
              <ScrollText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">{combatLog[0]}</span>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Area: Player Rig, Hand, and End Turn Button */}
      <footer className="relative z-20 w-full flex flex-col items-center">
        {/* End Turn Floating Button */}
        <div className="w-full max-w-4xl flex justify-end px-4 mb-2">
          <button
            onClick={isPlayerTurn && !isCombatOver ? endTurn : undefined}
            disabled={!isPlayerTurn || isCombatOver}
            className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold tracking-wider transition-all duration-200 border flex items-center gap-2 shadow-xl ${
              isPlayerTurn && !isCombatOver
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.4)] cursor-pointer active:scale-95'
                : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>{isPlayerTurn ? 'FINALIZAR TURNO' : 'TURNO ENEMIGO...'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Player Rig (HP, Shield, Energy Shards, Weapon) */}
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
          onUseWeapon={useWeapon}
        />

        {/* Player Hand Fan */}
        <HandView
          hand={hand}
          energy={energy}
          drawCount={drawPile.length}
          discardCount={discardPile.length}
          exhaustCount={exhaustPile.length}
          canPlayCard={(card) => combatEngine.canPlayCard(card)}
          getCardEffectiveCost={(card) => combatEngine.getCardEffectiveCost(card)}
          onPlayCard={playCard}
        />
      </footer>

      {/* Combat Victory Modal Overlay */}
      {isCombatOver && result === 'VICTORY' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-gradient-to-b from-slate-900 to-[#0b0f19] border-2 border-cyan-500/80 rounded-2xl p-6 shadow-[0_0_40px_rgba(0,240,255,0.3)] text-center">
            <div className="w-16 h-16 rounded-full bg-cyan-950 border border-cyan-400 flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(0,240,255,0.6)]">
              <Trophy className="w-8 h-8 text-cyan-300" />
            </div>
            <h2 className="text-xl font-bold font-cyber tracking-wider text-slate-100">
              ¡AMENAZA NEUTRALIZADA!
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-1">
              Has derrotado a {enemy.name}. Todos los sistemas estabilizados.
            </p>

            <div className="my-4 p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-around">
              <div className="text-center">
                <span className="text-[10px] uppercase font-mono text-slate-400 block">Créditos Obtenidos</span>
                <span className="text-sm font-mono font-bold text-amber-400">+{enemy.rewards.credits}</span>
              </div>
              <div className="text-center">
                <span className="text-[10px] uppercase font-mono text-slate-400 block">Experiencia</span>
                <span className="text-sm font-mono font-bold text-cyan-400">+{enemy.rewards.xp} XP</span>
              </div>
            </div>

            <button
              onClick={proceedAfterCombat}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono font-bold text-sm tracking-wider shadow-[0_0_20px_rgba(0,240,255,0.4)] transition cursor-pointer active:scale-95"
            >
              RECLAMAR RECOMPENSAS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
