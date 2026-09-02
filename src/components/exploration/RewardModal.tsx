import React from 'react';
import { useGame } from '../../engine/GameContext';
import { CardView } from '../combat/CardView';
import { Gift, Cpu, X } from 'lucide-react';

export const RewardModal: React.FC = () => {
  const {
    cardRewardChoices,
    implantReward,
    claimCardReward,
    skipReward
  } = useGame();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-3xl bg-gradient-to-b from-[#0e1424] via-slate-950 to-black border-2 border-cyan-500/80 rounded-2xl shadow-[0_0_50px_rgba(0,240,255,0.3)] p-6 flex flex-col items-center">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2 text-cyan-400">
          <Gift className="w-6 h-6" />
          <h2 className="text-xl sm:text-2xl font-bold font-cyber text-slate-100 tracking-wider">
            BOTÍN DE COMBATE RECUPERADO
          </h2>
        </div>
        <p className="text-xs font-mono text-slate-400 mb-6 text-center">
          Elige 1 protocolo o armamento para integrar permanentemente en tu mazo neuronal:
        </p>

        {/* Optional Cyberware Implant Reward if Elite or Boss */}
        {implantReward && (
          <div className="w-full max-w-md p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/60 mb-6 flex items-center gap-3 shadow-lg">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-slate-950 border border-cyan-400 text-cyan-300">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-mono font-bold text-cyan-300 uppercase">
                ¡Implante Cibernético Élite Desbloqueado!
              </div>
              <div className="text-sm font-bold font-cyber text-slate-100">{implantReward.name}</div>
              <div className="text-xs font-mono text-slate-300">{implantReward.description}</div>
            </div>
          </div>
        )}

        {/* 3 Card Choices Fan */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {cardRewardChoices.map((card) => (
            <div
              key={card.id}
              onClick={() => claimCardReward(card)}
              className="transform hover:scale-105 transition duration-200 cursor-pointer flex flex-col items-center"
            >
              <CardView card={card} />
              <button className="mt-2 w-full py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-mono font-bold text-xs tracking-wide shadow cursor-pointer">
                Elegir Esta Carta
              </button>
            </div>
          ))}
        </div>

        {/* Skip Reward Button */}
        <button
          onClick={skipReward}
          className="px-5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-slate-200 font-mono text-xs transition flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Saltar selección de carta</span>
        </button>
      </div>
    </div>
  );
};
