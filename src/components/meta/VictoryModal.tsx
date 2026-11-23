import React, { useEffect } from 'react';
import { useGame } from '../../engine/GameContext';
import { getEpilogue, getPactChronicle } from '../../data/story';
import { ALERT_PERCENT_PER_LEVEL } from '../../data/encounters';
import { exposureEpilogue, getExposure } from '../../data/resonances';
import { getPreferences } from '../../engine/preferences';
import confetti from 'canvas-confetti';
import {
  Trophy,
  RotateCcw,
  Crosshair,
  Coins,
  Layers,
  Cpu,
  Sparkles,
  Star,
  ChevronsUp,
  ScrollText,
  TriangleAlert
} from 'lucide-react';

export const VictoryModal: React.FC = () => {
  const { stats, restartRun, storyFlags } = useGame();

  useEffect(() => {
    if (!getPreferences().motion) return;
    // Launch celebratory cyber confetti
    const duration = 3.5 * 1000;
    const animationEnd = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#00f0ff', '#ff0077', '#ffb703', '#39ff14']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#00f0ff', '#ff0077', '#ffb703', '#39ff14']
      });

      if (Date.now() < animationEnd) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  const totalScore = (stats.enemiesDefeated * 250) + (stats.creditsEarned * 2) + (stats.implantsCollected * 500);
  // v4: the ending depends on what happened to Echo-4 (SPEC §3) and reactive pact chains (2.2).
  const epilogue = getEpilogue(storyFlags);
  const pactChronicle = getPactChronicle(storyFlags);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* Cyan / Blue celebratory radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-950/40 via-slate-950 to-black pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg p-8 rounded-2xl bg-gradient-to-b from-[#0a1426] via-slate-950 to-black border-2 border-cyan-400 shadow-[0_0_80px_rgba(0,240,255,0.4)] text-center">
        <div className="w-24 h-24 rounded-full bg-cyan-950/90 border-2 border-cyan-400 flex items-center justify-center mx-auto mb-4 shadow-[0_0_40px_rgba(0,240,255,0.8)]">
          <Trophy className="w-12 h-12 text-cyan-300 animate-bounce" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950 border border-cyan-400 text-cyan-300 font-mono text-xs mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>INCURSIÓN COMPLETADA CON ÉXITO</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black font-cyber text-slate-100 tracking-wider">
          LA SINGULARIDAD HA SIDO SELLADA
        </h1>
        <p className="text-xs font-mono text-slate-300 mt-2 max-w-md mx-auto">
          Has purgado al Núcleo de la Singularidad y rescatado los sectores del colapso de antimateria. Te has convertido en una leyenda del cosmos.
        </p>

        {/* Epilogue: the consequences of the Echo-4 chain */}
        <p className="pact-ending">{exposureEpilogue(getExposure(storyFlags))}</p>
        {epilogue && (
          <div className="mt-5 p-4 rounded-xl bg-slate-950/90 border border-violet-500/40 text-left">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-violet-300 mb-1.5">
              <ScrollText className="w-3.5 h-3.5" />
              <span>Epílogo</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold font-cyber text-violet-200 mb-2">
              {epilogue.title}
            </h2>
            <div className="space-y-2">
              {epilogue.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="text-xs font-mono text-slate-300 leading-relaxed">
                  {paragraph}
                </p>
              ))}
              {pactChronicle.length > 0 && (
                <div className="pt-2 mt-2 border-t border-violet-500/30 space-y-1.5">
                  {pactChronicle.map((note, idx) => (
                    <p key={idx} className="text-[11px] font-mono text-purple-200/90 leading-relaxed">
                      • {note}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Score and Stats */}
        <div className="my-6 p-5 rounded-xl bg-slate-950/90 border border-cyan-500/40 text-left font-mono text-xs space-y-2.5">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800 text-sm">
            <span className="font-bold text-cyan-300">PUNTUACIÓN FINAL DE OPERACIÓN:</span>
            <span className="text-base font-bold text-amber-400">{totalScore} PTS</span>
          </div>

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
              <Crosshair className="w-3.5 h-3.5 text-rose-500" /> Amenazas Neutralizadas:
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
              <Coins className="w-3.5 h-3.5 text-amber-400" /> Créditos Saqueados:
            </span>
            <span className="font-bold text-amber-400">{stats.creditsEarned}</span>
          </div>

          <div className="flex justify-between text-slate-300">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" /> Implantes Cibernéticos:
            </span>
            <span className="font-bold text-emerald-400">{stats.implantsCollected}</span>
          </div>

          {stats.highestAlert !== undefined && (
            <div className="flex justify-between text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-400">
                <TriangleAlert className="w-3.5 h-3.5 text-rose-400" /> Alerta Máxima Alcanzada:
              </span>
              <span className="font-bold text-rose-300">
                {stats.highestAlert}
                {stats.highestAlert > 0 && (
                  <span className="text-slate-500 font-normal"> (+{stats.highestAlert * ALERT_PERCENT_PER_LEVEL}% enemigos)</span>
                )}
              </span>
            </div>
          )}
        </div>

        <button
          onClick={restartRun}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-mono font-bold text-sm tracking-wider shadow-[0_0_30px_rgba(0,240,255,0.5)] transition cursor-pointer active:scale-95 flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>INICIAR NUEVA PARTIDA (OTRA CLASE)</span>
        </button>
      </div>
    </div>
  );
};
