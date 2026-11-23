import React from 'react';
import { useGame } from '../../engine/GameContext';
import { SectorNode } from '../../types/game';
import { SECTORS } from '../../data/sectors';
import { ALERT_PERCENT_PER_LEVEL } from '../../data/encounters';
import { SectorBackdrop } from '../common/SectorBackdrop';
import { openSettingsDialog } from '../common/Settings';
import { PactPanel } from './PactPanel';
import { EXPOSURE_COSTS } from '../../data/resonances';
import {
  Crosshair,
  Skull,
  Flame,
  Cpu,
  ShoppingCart,
  BatteryCharging,
  Radio,
  Coins,
  Layers,
  Heart,
  ChevronRight,
  Lock,
  Star,
  Split,
  TriangleAlert,
  SlidersHorizontal
} from 'lucide-react';

export const SectorMapView: React.FC = () => {
  const {
    currentSectorId,
    currentFloor,
    floorChoices,
    selectNode,
    advanceToNextFloor,
    playerHp,
    playerMaxHp,
    credits,
    deck,
    implants,
    level,
    xpToNextLevel,
    openDeckModal,
    openImplantsModal,
    alert
    , voidExposure
  } = useGame();

  const sector = SECTORS.find(s => s.id === currentSectorId) || SECTORS[0];

  const getNodeIcon = (type: SectorNode['type']) => {
    switch (type) {
      case 'BOSS': return <Skull className="w-6 h-6 text-rose-500 animate-pulse" />;
      case 'ELITE': return <Flame className="w-6 h-6 text-amber-400" />;
      case 'COMBAT': return <Crosshair className="w-6 h-6 text-red-400" />;
      case 'EVENT': return <Cpu className="w-6 h-6 text-cyan-400" />;
      case 'MERCHANT': return <ShoppingCart className="w-6 h-6 text-emerald-400" />;
      case 'REST': return <BatteryCharging className="w-6 h-6 text-blue-400" />;
      default: return <Radio className="w-6 h-6 text-slate-400" />;
    }
  };

  const getNodeBadge = (type: SectorNode['type']) => {
    switch (type) {
      case 'BOSS': return { text: 'JEFE DE SECTOR', color: 'bg-rose-950 border-rose-500 text-rose-300' };
      case 'ELITE': return { text: 'ENEMIGO ÉLITE', color: 'bg-amber-950 border-amber-500 text-amber-300' };
      case 'COMBAT': return { text: 'COMBATE HOSTIL', color: 'bg-red-950 border-red-500 text-red-300' };
      case 'EVENT': return { text: 'EVENTO NARRATIVO', color: 'bg-cyan-950 border-cyan-500 text-cyan-300' };
      case 'MERCHANT': return { text: 'BAHÍA DE COMERCIO', color: 'bg-emerald-950 border-emerald-500 text-emerald-300' };
      case 'REST': return { text: 'CRIO-RECARGA', color: 'bg-blue-950 border-blue-500 text-blue-300' };
      default: return { text: 'NODO', color: 'bg-slate-900 border-slate-600 text-slate-300' };
    }
  };

  const hasAtLeastOneCompleted = floorChoices.some(n => n.isCompleted);
  // v4 (SPEC §4): the second and later COMBAT/ELITE/EVENT node of a floor each
  // raise the alert by 1, and every alert level scales enemies by +ALERT_PERCENT_PER_LEVEL%.
  const alertLevel = alert || 0;
  const raisesAlert = (type: SectorNode['type']) =>
    type === 'COMBAT' || type === 'ELITE' || type === 'EVENT';
  const allResolved =
    floorChoices.length > 0 && floorChoices.every(n => n.isCompleted || n.isLocked);
  const completedCount = floorChoices.filter(n => n.isCompleted).length;

  // A floor is "exclusive" when two or more of its nodes share a group id.
  const exclusiveGroups = floorChoices
    .map(n => n.exclusiveGroup)
    .filter((g): g is string => !!g);
  const hasExclusiveChoice = exclusiveGroups.some(
    (g, idx) => exclusiveGroups.indexOf(g) !== idx
  );

  const xpPercent = xpToNextLevel
    ? Math.max(0, Math.min(100, (xpToNextLevel.current / Math.max(1, xpToNextLevel.required)) * 100))
    : 100;

  return (
    <div className="min-h-screen bg-[#06080f] flex flex-col justify-between py-4 px-4 relative overflow-hidden">
      {/* Thematic Act/Sector Backdrop */}
      <SectorBackdrop sectorId={currentSectorId} voidExposure={voidExposure} />

      {/* Top Header Navigation */}
      <header className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-2 pb-3 border-b border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-slate-200 font-mono text-xs">
              <Heart className="w-4 h-4 text-rose-500" />
              <span className="font-bold">{playerHp}/{playerMaxHp} HP</span>
            </div>
            <div className="flex items-center gap-1 text-amber-300 font-mono text-xs ml-1">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-bold">{credits}</span>
            </div>

            {alertLevel > 0 && (
              <div
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-950/70 border border-rose-500/60 text-rose-300 font-mono text-[11px] font-bold ml-1 shadow-[0_0_12px_rgba(244,63,94,0.25)] animate-pulse"
                title={`La seguridad del sector te ha detectado: cada nivel de alerta sube el ataque y la vida de los enemigos un ${ALERT_PERCENT_PER_LEVEL}%.`}
              >
                <TriangleAlert className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">Alerta {alertLevel} · enemigos +{alertLevel * ALERT_PERCENT_PER_LEVEL}%</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openDeckModal}
              className="flex items-center gap-1 px-3 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Mazo ({deck.length})</span>
            </button>
            <button
              onClick={openImplantsModal}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 transition cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>Implantes ({implants.length})</span>
            </button>
            <button
              onClick={openSettingsDialog}
              aria-label="Ajustes de audio y accesibilidad"
              title="Ajustes"
              className="flex items-center justify-center min-w-[36px] min-h-[36px] px-2 rounded bg-slate-900 border border-slate-700 hover:border-teal-400 text-slate-300 hover:text-teal-200 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Level + XP progress */}
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-950/70 border border-violet-500/50 text-violet-200 font-mono text-[11px] font-bold whitespace-nowrap">
            <Star className="w-3 h-3 text-violet-300" />
            Nivel {level}
          </span>

          <div className="flex-1 min-w-0">
            <div className="relative w-full h-2 rounded-full bg-slate-900 border border-slate-700 overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-violet-400 transition-all duration-500"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          <span className="font-mono text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
            {xpToNextLevel
              ? `${xpToNextLevel.current} / ${xpToNextLevel.required} XP`
              : 'NIVEL MÁXIMO'}
          </span>
        </div>
      </header>

      {/* Main Map Navigation Center */}
      <main className="relative z-10 w-full max-w-2xl mx-auto my-auto py-4">
        <div className="signal-label mb-3" title={EXPOSURE_COSTS[voidExposure]}>Contacto con el Vacío {voidExposure}/3</div>
        {voidExposure > 0 && <details className="contact-details"><summary>Amenazas del contacto</summary>{EXPOSURE_COSTS.slice(1, voidExposure + 1).map(t => <p key={t}>{t}</p>)}</details>}
        <PactPanel />
        {/* Sector Dossier Header */}
        <div className="text-center mb-6">
          <div className="inline-block px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 text-xs font-mono tracking-widest uppercase mb-2 shadow-[0_0_15px_rgba(0,240,255,0.3)]">
            Navegación Táctica de Sector
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-cyber text-slate-100 tracking-wide">
            {sector.name}
          </h1>
          <p className="text-xs font-mono text-slate-400 mt-1 max-w-lg mx-auto">
            {sector.description}
          </p>

          {/* Floor Progress Bar */}
          <div className="flex items-center justify-center gap-2 mt-4">
            {Array.from({ length: 6 }).map((_, idx) => {
              const floorNum = idx + 1;
              const isPast = floorNum < currentFloor;
              const isCurrent = floorNum === currentFloor;
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-center w-8 h-8 rounded-lg font-mono text-xs font-bold border transition-all ${
                    isCurrent
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.6)] scale-110'
                      : isPast
                        ? 'bg-slate-900 text-slate-500 border-slate-800'
                        : 'bg-slate-950 text-slate-600 border-slate-800/60'
                  }`}
                >
                  {floorNum === 6 ? <Skull className="w-3.5 h-3.5" /> : floorNum}
                </div>
              );
            })}
          </div>
        </div>

        {/* Branching Floor Choice Cards */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1 gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400">
              -- Objetivos en Piso {currentFloor} --
            </span>
            <span className="text-[11px] font-mono text-cyan-400 font-bold whitespace-nowrap">
              Completados: {completedCount} / {floorChoices.length}
            </span>
          </div>

          {/* Exclusive-choice hint */}
          {hasExclusiveChoice && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-950/40 border border-amber-500/50 text-amber-300 font-mono text-[11px]">
              <Split className="w-4 h-4 shrink-0" />
              <span>Elegir uno cierra el otro</span>
            </div>
          )}

          {floorChoices.map((node) => {
            const badge = getNodeBadge(node.type);
            const isDone = node.isCompleted;
            const isLocked = !!node.isLocked && !isDone;
            const isSelectable = !isDone && !isLocked;

            return (
              <div
                key={node.id}
                role="button"
                tabIndex={isSelectable ? 0 : -1}
                aria-disabled={!isSelectable}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (isSelectable) selectNode(node); } }}
                onClick={() => isSelectable && selectNode(node)}
                className={`group relative p-4 rounded-2xl border transition-all duration-200 ${
                  isLocked
                    ? 'bg-slate-950/60 border-slate-800 opacity-45 cursor-not-allowed grayscale'
                    : isDone
                      ? 'bg-emerald-950/20 border-emerald-500/40 opacity-60 cursor-not-allowed'
                      : 'bg-gradient-to-r from-slate-900/90 via-[#0d1322] to-slate-900/90 border-slate-700/70 hover:border-cyan-400 cursor-pointer shadow-xl hover:shadow-[0_0_25px_rgba(0,240,255,0.25)] transform hover:-translate-y-1'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  {/* Left Icon */}
                  <div className={`flex items-center justify-center w-12 h-12 rounded-xl bg-slate-950 border shadow-inner shrink-0 ${
                    isLocked
                      ? 'border-slate-800 text-slate-600'
                      : isDone
                        ? 'border-emerald-500/40 text-emerald-400'
                        : 'border-slate-700 group-hover:border-cyan-400/80'
                  }`}>
                    {isLocked ? <Lock className="w-6 h-6 text-slate-500" /> : getNodeIcon(node.type)}
                  </div>

                  {/* Node Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        isLocked
                          ? 'bg-slate-900 border-slate-700 text-slate-500'
                          : isDone
                            ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                            : badge.color
                      }`}>
                        {isLocked ? 'RUTA CERRADA' : isDone ? '✓ COMPLETADO' : badge.text}
                      </span>

                      {/* v4: exploring one more node of this floor costs alert */}
                      {hasAtLeastOneCompleted && isSelectable && raisesAlert(node.type) && (
                        <span
                          className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-500/50 text-rose-300 text-[10px] font-mono font-bold whitespace-nowrap"
                          title={`Ya completaste un nodo en este piso: entrar aquí sube la alerta en 1 (+${ALERT_PERCENT_PER_LEVEL}% de ataque y vida enemigos).`}
                        >
                          <TriangleAlert className="w-3 h-3 shrink-0" />
                          <span>+1 alerta</span>
                        </span>
                      )}

                      {/* Enemy count crosshairs */}
                      {!!node.enemyCount && node.enemyCount > 0 && (
                        <span
                          className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-950/60 border border-red-600/50 text-red-300"
                          title={`${node.enemyCount} hostil(es)`}
                        >
                          {Array.from({ length: Math.min(3, node.enemyCount) }).map((_, i) => (
                            <Crosshair key={i} className="w-3 h-3" />
                          ))}
                        </span>
                      )}

                      <h3 className={`text-sm sm:text-base font-bold font-cyber truncate ${
                        isLocked
                          ? 'text-slate-500'
                          : isDone
                            ? 'text-slate-400 line-through'
                            : 'text-slate-100 group-hover:text-cyan-300 transition'
                      }`}>
                        {node.name}
                      </h3>
                    </div>
                    <p className="text-xs font-mono text-slate-400 line-clamp-2">
                      {isLocked
                        ? 'Sellado tras elegir la ruta alternativa de este piso.'
                        : node.description}
                    </p>
                  </div>

                  {/* Right Action Trigger */}
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full transition shrink-0 ${
                    isLocked
                      ? 'bg-slate-900 text-slate-600 border border-slate-800'
                      : isDone
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                        : 'bg-slate-800/80 group-hover:bg-cyan-500 group-hover:text-slate-950 text-slate-300'
                  }`}>
                    {isLocked ? (
                      <Lock className="w-4 h-4" />
                    ) : isDone ? (
                      <span className="text-xs font-bold">✓</span>
                    ) : (
                      <ChevronRight className="w-5 h-5" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Zone Advance Action Banner */}
        {hasAtLeastOneCompleted && (
          <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-cyan-950/80 border-2 border-cyan-400 shadow-[0_0_25px_rgba(0,240,255,0.3)] flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
            <div>
              <div className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                {allResolved ? '★ Sector Despejado' : 'Ruta Habilitada Hacia el Siguiente Piso'}
              </div>
              <p className="text-[11px] font-mono text-slate-300 mt-0.5">
                {allResolved
                  ? 'Todos los objetivos del piso fueron neutralizados o quedaron sellados.'
                  : 'Puedes continuar explorando los nodos restantes para más botín o avanzar ahora.'}
              </p>
            </div>

            <button
              onClick={advanceToNextFloor}
              className="w-full sm:w-auto px-5 min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(0,240,255,0.4)] transition cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>AVANZAR AL SIGUIENTE PISO</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </main>

      {/* Footer Lore Status */}
      <footer className="relative z-10 text-center text-[11px] font-mono text-slate-500">
        VOIDCASTER 2.2 • SECTOR {currentSectorId} DE 3
      </footer>
    </div>
  );
};
