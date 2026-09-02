import React from 'react';
import { useGame } from '../../engine/GameContext';
import { SectorNode } from '../../types/game';
import { SECTORS } from '../../data/sectors';
import { SectorBackdrop } from '../common/SectorBackdrop';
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
  ChevronRight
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
    openDeckModal,
    openImplantsModal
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
    }
  };

  const hasAtLeastOneCompleted = floorChoices.some(n => n.isCompleted);
  const allCompleted = floorChoices.length > 0 && floorChoices.every(n => n.isCompleted);
  const completedCount = floorChoices.filter(n => n.isCompleted).length;

  return (
    <div className="min-h-screen bg-[#06080f] flex flex-col justify-between py-4 px-4 relative overflow-hidden">
      {/* Thematic Act/Sector Backdrop */}
      <SectorBackdrop sectorId={currentSectorId} />

      {/* Top Header Navigation */}
      <header className="relative z-10 w-full max-w-2xl mx-auto flex items-center justify-between pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-slate-200 font-mono text-xs">
            <Heart className="w-4 h-4 text-rose-500" />
            <span className="font-bold">{playerHp}/{playerMaxHp} HP</span>
          </div>
          <div className="flex items-center gap-1 text-amber-300 font-mono text-xs ml-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-bold">{credits}</span>
          </div>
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
            className="flex items-center gap-1 px-3 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 transition cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Implantes ({implants.length})</span>
          </button>
        </div>
      </header>

      {/* Main Map Navigation Center */}
      <main className="relative z-10 w-full max-w-2xl mx-auto my-auto py-4">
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

          {/* Floor Progress Bar (Dawncaster Canto / Floor system) */}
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

        {/* Branching Floor Choice Cards (Dawncaster Zone Sweep) */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400">
              -- Objetivos Disponibles en Piso {currentFloor} --
            </span>
            <span className="text-[11px] font-mono text-cyan-400 font-bold">
              Completados: {completedCount} / {floorChoices.length}
            </span>
          </div>

          {floorChoices.map((node) => {
            const badge = getNodeBadge(node.type);
            const isDone = node.isCompleted;

            return (
              <div
                key={node.id}
                onClick={() => !isDone && selectNode(node)}
                className={`group relative p-4 rounded-2xl border transition-all duration-200 ${
                  isDone
                    ? 'bg-emerald-950/20 border-emerald-500/40 opacity-60 cursor-not-allowed'
                    : 'bg-gradient-to-r from-slate-900/90 via-[#0d1322] to-slate-900/90 border-slate-700/70 hover:border-cyan-400 cursor-pointer shadow-xl hover:shadow-[0_0_25px_rgba(0,240,255,0.25)] transform hover:-translate-y-1'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  {/* Left Icon */}
                  <div className={`flex items-center justify-center w-12 h-12 rounded-xl bg-slate-950 border shadow-inner ${
                    isDone ? 'border-emerald-500/40 text-emerald-400' : 'border-slate-700 group-hover:border-cyan-400/80'
                  }`}>
                    {getNodeIcon(node.type)}
                  </div>

                  {/* Node Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        isDone ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : badge.color
                      }`}>
                        {isDone ? '✓ COMPLETADO' : badge.text}
                      </span>
                      <h3 className={`text-sm sm:text-base font-bold font-cyber ${
                        isDone ? 'text-slate-400 line-through' : 'text-slate-100 group-hover:text-cyan-300 transition'
                      }`}>
                        {node.name}
                      </h3>
                    </div>
                    <p className="text-xs font-mono text-slate-400 line-clamp-2">
                      {node.description}
                    </p>
                  </div>

                  {/* Right Action Trigger */}
                  <div className={`flex items-center justify-center w-9 h-9 rounded-full transition ${
                    isDone 
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40' 
                      : 'bg-slate-800/80 group-hover:bg-cyan-500 group-hover:text-slate-950 text-slate-300'
                  }`}>
                    {isDone ? (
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

        {/* Dawncaster Zone Advance Action Banner */}
        {hasAtLeastOneCompleted && (
          <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-cyan-950/80 border-2 border-cyan-400 shadow-[0_0_25px_rgba(0,240,255,0.3)] flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
            <div>
              <div className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                {allCompleted ? '★ Sector Despejado al 100%' : 'Ruta Habilitada Hacia el Siguiente Piso'}
              </div>
              <p className="text-[11px] font-mono text-slate-300 mt-0.5">
                {allCompleted 
                  ? 'Todos los objetivos del piso fueron neutralizados.' 
                  : 'Puedes continuar explorando los nodos restantes para más botín o avanzar ahora.'}
              </p>
            </div>

            <button
              onClick={advanceToNextFloor}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-mono font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(0,240,255,0.4)] transition cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>AVANZAR AL SIGUIENTE PISO</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </main>

      {/* Footer Lore Status */}
      <footer className="relative z-10 text-center text-[11px] font-mono text-slate-500">
        VOIDCASTER v1.0 • SECTOR {currentSectorId} DE 3
      </footer>
    </div>
  );
};
