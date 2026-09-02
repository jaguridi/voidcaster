import React from 'react';
import { useGame } from '../../engine/GameContext';
import { META_UPGRADES_DATABASE } from '../../data/metaUpgrades';
import { Sparkles, X, Heart, Shield, Coins, Zap, Crosshair, Check } from 'lucide-react';

export const QuantumTerminalModal: React.FC = () => {
  const {
    metaState,
    isQuantumModalOpen,
    closeQuantumModal,
    buyMetaUpgrade
  } = useGame();

  if (!isQuantumModalOpen) return null;

  const getUpgradeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Heart': return <Heart className="w-5 h-5 text-rose-400" />;
      case 'Shield': return <Shield className="w-5 h-5 text-cyan-400" />;
      case 'Coins': return <Coins className="w-5 h-5 text-amber-400" />;
      case 'Zap': return <Zap className="w-5 h-5 text-yellow-400" />;
      case 'Crosshair': return <Crosshair className="w-5 h-5 text-red-400" />;
      default: return <Sparkles className="w-5 h-5 text-purple-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[90vh] bg-gradient-to-b from-[#0f172a] via-slate-950 to-black border-2 border-purple-500/80 rounded-2xl shadow-[0_0_50px_rgba(168,85,247,0.3)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-purple-500/30 bg-slate-900/70">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-950 border border-purple-400 text-purple-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-cyber text-slate-100 tracking-wider">
                CENTRO DE MEJORAS CUÁNTICAS
              </h2>
              <p className="text-[11px] font-mono text-purple-300">
                Mejoras permanentes persistentes entre todas tus partidas
              </p>
            </div>
          </div>

          <button
            onClick={closeQuantumModal}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Currency Counter Banner */}
        <div className="px-6 py-3 bg-purple-950/40 border-b border-purple-500/20 flex items-center justify-between">
          <span className="text-xs font-mono text-purple-200">
            Esquirlas del Vacío Acumuladas:
          </span>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-purple-900/60 border border-purple-400 text-purple-200 font-mono font-bold text-sm shadow">
            <Sparkles className="w-4 h-4 text-purple-300" />
            <span>{metaState.voidShards} Esquirlas</span>
          </div>
        </div>

        {/* Upgrades List */}
        <div className="flex-1 p-6 overflow-y-auto space-y-3">
          {META_UPGRADES_DATABASE.map((upgrade) => {
            const currentLevel = metaState.upgrades[upgrade.id] || 0;
            const isMax = currentLevel >= upgrade.maxLevel;
            const cost = Math.round(upgrade.cost * (1 + currentLevel * 0.75));
            const canAfford = metaState.voidShards >= cost;

            return (
              <div
                key={upgrade.id}
                className="p-4 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between gap-4 shadow transition hover:border-purple-500/60"
              >
                <div className="flex items-center gap-3.5">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-700 shrink-0">
                    {getUpgradeIcon(upgrade.icon)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold font-cyber text-slate-100">
                        {upgrade.name}
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-950 border border-purple-500/40 text-purple-300">
                        Nivel {currentLevel}/{upgrade.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">
                      {upgrade.description}
                    </p>
                    <span className="inline-block mt-1 text-[10px] font-mono font-bold text-emerald-400">
                      Efecto: {upgrade.effect}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => buyMetaUpgrade(upgrade.id, cost)}
                  disabled={isMax || !canAfford}
                  className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    isMax
                      ? 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                      : canAfford
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.4)] cursor-pointer active:scale-95'
                        : 'bg-slate-950 border border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  {isMax ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>MAXIMIZADO</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{cost} Esquirlas</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
