import React, { useState } from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { CARD_DATABASE, createCardInstance } from '../../data/cards';
import { IMPLANTS_DATABASE } from '../../data/implants';
import { Card, CyberwareImplant } from '../../types/game';
import { 
  ShoppingCart, 
  Sparkles, 
  Trash2, 
  Coins, 
  ChevronRight, 
  Cpu, 
  Layers
} from 'lucide-react';

export const CyberForgeModal: React.FC = () => {
  const {
    credits,
    deck,
    implants,
    corruptionLevel,
    buyCardInShop,
    buyImplantInShop,
    upgradeCardInDeck,
    removeCardFromDeck,
    leaveRestOrShop
  } = useGame();

  const [activeTab, setActiveTab] = useState<'BUY' | 'UPGRADE' | 'PURGE'>('BUY');

  const inflation = corruptionLevel >= 3 ? 1.3 : 1.0;
  const upgradeCost = Math.round(35 * inflation);
  const purgeCost = Math.round(45 * inflation);

  // Merchant catalog (static generation per visit)
  const [shopCards] = useState<Card[]>(() => {
    const keys = Object.keys(CARD_DATABASE).filter(k => CARD_DATABASE[k].type !== 'MALWARE');
    const shuffled = [...keys].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 4).map(k => createCardInstance(k));
  });

  const [shopImplants] = useState<CyberwareImplant[]>(() => {
    const keys = Object.keys(IMPLANTS_DATABASE).filter(k => !implants.some(i => i.id === k));
    const shuffled = [...keys].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 2).map(k => IMPLANTS_DATABASE[k]);
  });

  return (
    <div className="min-h-screen bg-[#06080e] flex flex-col justify-between py-4 px-4 relative overflow-hidden">
      {/* Background styling */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-950/20 via-slate-950 to-black pointer-events-none" />

      {/* Header Bar */}
      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-950 border border-amber-500/60 text-amber-400">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold font-cyber text-slate-100">
              Bahía de Fabricación Clandestina
            </h1>
            <p className="text-[11px] font-mono text-slate-400">
              Mejoras de firmware, armamento de contrabando y purga de memoria {corruptionLevel >= 3 && <span className="text-rose-400 font-bold">(+30% Inflación por Corrupción)</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-950/60 border border-amber-500/50 text-amber-300 font-mono text-xs font-bold shadow">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{credits} Créditos</span>
          </div>

          <button
            onClick={leaveRestOrShop}
            className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-mono text-slate-300 transition flex items-center gap-1 cursor-pointer"
          >
            <span>Salir</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Mode Navigation Tabs */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-center gap-2 my-4">
        <button
          onClick={() => setActiveTab('BUY')}
          className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'BUY'
              ? 'bg-amber-950/80 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Comprar Tecnología</span>
        </button>

        <button
          onClick={() => setActiveTab('UPGRADE')}
          className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'UPGRADE'
              ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200 shadow-[0_0_15px_rgba(0,240,255,0.3)]'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Mejorar ({upgradeCost} C)</span>
        </button>

        <button
          onClick={() => setActiveTab('PURGE')}
          className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
            activeTab === 'PURGE'
              ? 'bg-rose-950/80 border-rose-500 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          <span>Purgar ({purgeCost} C)</span>
        </button>
      </div>

      {/* Tab Contents */}
      <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto overflow-y-auto px-2">
        {activeTab === 'BUY' && (
          <div className="flex flex-col gap-6">
            {/* Cyberware Implants Section */}
            {shopImplants.length > 0 && (
              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span>Implantes Cibernéticos Disponibles</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {shopImplants.map((imp) => {
                    const price = Math.round((imp.costInShop || 75) * inflation);
                    const canAfford = credits >= price;
                    const alreadyOwned = implants.some(i => i.id === imp.id);

                    return (
                      <div
                        key={imp.id}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between gap-3 shadow"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950 border border-cyan-500/40 text-cyan-400">
                            <Cpu className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold font-cyber text-slate-100">{imp.name}</div>
                            <div className="text-[11px] font-mono text-slate-400 line-clamp-2 max-w-xs">{imp.description}</div>
                          </div>
                        </div>

                        <button
                          onClick={() => buyImplantInShop(imp)}
                          disabled={!canAfford || alreadyOwned}
                          className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition whitespace-nowrap ${
                            alreadyOwned
                              ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                              : canAfford
                                ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400 shadow cursor-pointer active:scale-95'
                                : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          {alreadyOwned ? 'Adquirido' : `${price} C`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cards Catalog */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Protocolos & Armamento a la Venta</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {shopCards.map((card) => {
                  const price = Math.round((card.costInShop || 40) * inflation);
                  const canAfford = credits >= price;

                  return (
                    <div key={card.id} className="flex flex-col items-center gap-2">
                      <CardView card={card} compact />
                      <button
                        onClick={() => buyCardInShop(card)}
                        disabled={!canAfford}
                        className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                          canAfford
                            ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400 shadow cursor-pointer active:scale-95'
                            : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        Comprar ({price} C)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'UPGRADE' && (
          <div>
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              Selecciona una carta de tu mazo para aumentar permanentemente su efectividad (máximo +2).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {deck.map((card) => {
                const isMaxLevel = (card.level || 0) >= 2;
                const canUpgrade = credits >= upgradeCost && !isMaxLevel;

                return (
                  <div key={card.id} className="flex flex-col items-center gap-2">
                    <CardView card={card} compact />
                    <button
                      onClick={() => upgradeCardInDeck(card.id)}
                      disabled={!canUpgrade}
                      className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                        isMaxLevel
                          ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                          : canUpgrade
                            ? 'bg-cyan-600 hover:bg-cyan-500 text-slate-950 border-cyan-400 shadow cursor-pointer active:scale-95'
                            : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {isMaxLevel ? 'Nivel Máx (+2)' : `Mejorar (${upgradeCost} C)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'PURGE' && (
          <div>
            <p className="text-xs font-mono text-slate-400 mb-3 text-center">
              Elimina permanentemente una carta obsoleta o malware infeccioso de tu mazo neural.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {deck.map((card) => {
                const canPurge = credits >= purgeCost && deck.length > 4;

                return (
                  <div key={card.id} className="flex flex-col items-center gap-2">
                    <CardView card={card} compact />
                    <button
                      onClick={() => removeCardFromDeck(card.id)}
                      disabled={!canPurge}
                      className={`w-full py-1.5 rounded-lg border font-mono text-xs font-bold transition ${
                        canPurge
                          ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow cursor-pointer active:scale-95'
                          : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Purgar ({purgeCost} C)
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Footer Return Button */}
      <footer className="relative z-10 w-full max-w-4xl mx-auto pt-4 flex justify-center">
        <button
          onClick={leaveRestOrShop}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-mono font-bold text-xs tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.3)] transition cursor-pointer active:scale-95 flex items-center gap-2"
        >
          <span>CONTINUAR EXPLORACIÓN DEL SECTOR</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
