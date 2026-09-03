import React, { useState } from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { BatteryCharging, Heart, Sparkles, ArrowLeft } from 'lucide-react';

export const RestStationModal: React.FC = () => {
  const {
    playerHp,
    playerMaxHp,
    deck,
    restHeal,
    upgradeCardInDeck,
    leaveRestOrShop
  } = useGame();

  const [mode, setMode] = useState<'CHOICE' | 'UPGRADE'>('CHOICE');
  // Matches SPEC-v3 section 5: rest heals 30% of max HP.
  const healAmount = Math.round(playerMaxHp * 0.3);

  const handleCardUpgrade = (cardId: string) => {
    upgradeCardInDeck(cardId, true);
    leaveRestOrShop();
  };

  return (
    <div className="min-h-screen bg-[#05070e] flex flex-col justify-between py-6 px-4 relative overflow-hidden">
      {/* Background radial blue glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-950/30 via-slate-950 to-black pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-500/40 text-blue-300 font-mono text-xs mb-3 shadow">
          <BatteryCharging className="w-4 h-4 text-blue-400" />
          <span>ESTACIÓN DE MANTENIMIENTO BIO-SINTÉTICA</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold font-cyber text-slate-100">
          Bahía de Crio-Recarga
        </h1>
        <p className="text-xs font-mono text-slate-400 mt-1">
          Un refugio seguro presurizado con suministros médicos y herramientas de calibración cuántica.
        </p>
      </header>

      {/* Choice or Upgrade Screen */}
      <main className="relative z-10 w-full max-w-2xl mx-auto my-auto py-4">
        {mode === 'CHOICE' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Option 1: Heal */}
            <div
              onClick={restHeal}
              className="p-6 rounded-2xl bg-gradient-to-b from-slate-900 to-[#0b1120] border-2 border-emerald-500/50 hover:border-emerald-400 shadow-xl hover:shadow-[0_0_30px_rgba(16,185,129,0.3)] transition-all transform hover:-translate-y-1 cursor-pointer flex flex-col items-center text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-emerald-950 border border-emerald-400 flex items-center justify-center mb-3 text-emerald-400 shadow-inner">
                <Heart className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold font-cyber text-slate-100 mb-1">
                Regeneración Bio-Molecular
              </h3>
              <p className="text-xs font-mono text-slate-400 mb-4">
                Sella el blindaje y regenera tejidos sintéticos.
              </p>
              <div className="px-3 py-1 rounded-full bg-emerald-950 border border-emerald-500/60 text-emerald-300 font-mono text-xs font-bold">
                Recupera +{healAmount} HP ({playerHp} / {playerMaxHp})
              </div>
            </div>

            {/* Option 2: Upgrade */}
            <div
              onClick={() => setMode('UPGRADE')}
              className="p-6 rounded-2xl bg-gradient-to-b from-slate-900 to-[#0b1120] border-2 border-cyan-500/50 hover:border-cyan-400 shadow-xl hover:shadow-[0_0_30px_rgba(0,240,255,0.3)] transition-all transform hover:-translate-y-1 cursor-pointer flex flex-col items-center text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-cyan-950 border border-cyan-400 flex items-center justify-center mb-3 text-cyan-400 shadow-inner">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold font-cyber text-slate-100 mb-1">
                Calibración de Software
              </h3>
              <p className="text-xs font-mono text-slate-400 mb-4">
                Optimiza el código de una carta para mejorar sus estadísticas.
              </p>
              <div className="px-3 py-1 rounded-full bg-cyan-950 border border-cyan-500/60 text-cyan-300 font-mono text-xs font-bold">
                Mejora 1 Carta (+1 Nivel)
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setMode('CHOICE')}
                className="flex items-center gap-1 text-xs font-mono text-slate-400 hover:text-white transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver</span>
              </button>
              <span className="text-xs font-mono text-cyan-300">
                Selecciona la carta que deseas calibrar gratis
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto p-1">
              {deck.map((card) => (
                <div
                  key={card.id}
                  onClick={() => handleCardUpgrade(card.id)}
                  className="cursor-pointer transform hover:scale-105 transition flex justify-center"
                >
                  <CardView card={card} compact />
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 text-center text-xs font-mono text-slate-500">
        Salud actual: {playerHp} / {playerMaxHp} HP
      </footer>
    </div>
  );
};
