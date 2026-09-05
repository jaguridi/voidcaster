import React from 'react';
import { useGame } from '../../engine/GameContext';
import { Skull, RotateCcw, Crosshair, Coins, Layers, Clock, Star, ChevronsUp } from 'lucide-react';

export const GameOverModal: React.FC = () => {
  const { currentSectorId, currentFloor, stats, restartRun, combatState, seed, voidExposure } = useGame();

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* Red alert atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-rose-950/40 via-black to-black pointer-events-none" />

      <div className="relative z-10 w-full max-w-md p-8 rounded-2xl bg-gradient-to-b from-[#160b10] to-black border-2 border-rose-600/70 shadow-[0_0_60px_rgba(225,29,72,0.4)] text-center">
        <div className="w-20 h-20 rounded-full bg-rose-950/80 border-2 border-rose-500 flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(225,29,72,0.8)] animate-pulse">
          <Skull className="w-10 h-10 text-rose-400" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-black font-cyber text-rose-400 tracking-wider">
          ENLACE NEURAL PERDIDO
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-2">
          Tu armazón mecánico ha sido destruido en el Sector {currentSectorId} (Piso {currentFloor}).
        </p>

        {/* Statistics breakdown */}
        <div className="tactical-guide text-left"><strong>Última señal recibida</strong><p>{combatState?.combatLog.slice(1, 3).reverse().join(' ')}</p><p>Semilla {seed} · contacto {voidExposure}/3</p><p>Tu bitácora conserva estas coordenadas para volver a intentarlo.</p></div>
        <div className="my-6 p-4 rounded-xl bg-slate-950 border border-slate-800 text-left font-mono text-xs space-y-2">
          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <ChevronsUp className="w-3.5 h-3.5 text-violet-400" /> Nivel Máximo Alcanzado:
            </span>
            <span className="font-bold text-violet-300">{stats.highestLevel}</span>
          </div>

          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Star className="w-3.5 h-3.5 text-fuchsia-400" /> Experiencia Acumulada:
            </span>
            <span className="font-bold text-fuchsia-300">{stats.xpEarned} XP</span>
          </div>

          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Crosshair className="w-3.5 h-3.5 text-rose-500" /> Enemigos Derrotados:
            </span>
            <span className="font-bold text-slate-100">{stats.enemiesDefeated}</span>
          </div>

          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> Cartas Ejecutadas:
            </span>
            <span className="font-bold text-slate-100">{stats.cardsPlayed}</span>
          </div>

          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Coins className="w-3.5 h-3.5 text-amber-400" /> Créditos Obtenidos:
            </span>
            <span className="font-bold text-amber-400">{stats.creditsEarned}</span>
          </div>

          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-purple-400" /> Turnos Sobrevividos:
            </span>
            <span className="font-bold text-slate-100">{stats.turnsTaken}</span>
          </div>
        </div>

        <button
          onClick={restartRun}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-red-500 text-white font-mono font-bold text-xs tracking-wider shadow-[0_0_25px_rgba(225,29,72,0.4)] transition cursor-pointer active:scale-95 flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>REINICIAR NUEVA INCURSIÓN</span>
        </button>
      </div>
    </div>
  );
};
