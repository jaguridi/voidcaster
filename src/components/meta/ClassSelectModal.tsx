import React, { useState } from 'react';
import { useGame } from '../../engine/GameContext';
import { CHARACTER_CLASSES } from '../../data/classes';
import { CORRUPTION_LEVELS } from '../../data/corruption';
import { ArtImage } from '../common/ArtImage';
import { classArt } from '../../art/artPaths';
import { 
  Crosshair, 
  Shield, 
  Cpu, 
  Skull, 
  Heart, 
  Zap, 
  Sparkles, 
  ChevronRight,
  Play,
  RotateCcw,
  Flame
} from 'lucide-react';

export const ClassSelectModal: React.FC = () => {
  const { 
    startRun, 
    metaState, 
    openQuantumModal, 
    hasSavedRun, 
    savedRunData, 
    resumeSavedRun, 
    abandonSavedRun,
    corruptionLevel,
    setCorruptionLevel
  } = useGame();

  const [selectedClassId, setSelectedClassId] = useState<string>(CHARACTER_CLASSES[0].id);

  const selectedClass = CHARACTER_CLASSES.find(c => c.id === selectedClassId) || CHARACTER_CLASSES[0];
  const activeCorruption = CORRUPTION_LEVELS.find(c => c.level === corruptionLevel) || CORRUPTION_LEVELS[0];

  const getClassIcon = (id: string) => {
    switch (id) {
      case 'CYBER_OPERATIVE': return <Crosshair className="w-6 h-6 text-cyan-400" />;
      case 'EXO_DREADNOUGHT': return <Shield className="w-6 h-6 text-amber-400" />;
      case 'NANO_MANCER': return <Cpu className="w-6 h-6 text-emerald-400" />;
      case 'VOID_STALKER': return <Skull className="w-6 h-6 text-purple-400" />;
      default: return <Zap className="w-6 h-6 text-slate-300" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#04060b] flex flex-col justify-between py-6 px-4 relative overflow-hidden">
      {/* Dynamic Cyber Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-cyan-950/20 via-[#05070d] to-black pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#00f0ff08_1px,transparent_1px),linear-gradient(to_bottom,#00f0ff08_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* Top Header Navigation & Meta Terminal Trigger */}
      <header className="relative z-10 w-full max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 text-xs font-mono tracking-widest uppercase shadow">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Roguelike Deckbuilder Táctico Sci-Fi</span>
          </div>
        </div>

        {/* Quantum Tech Tree Button */}
        <button
          onClick={openQuantumModal}
          className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-purple-950/80 border border-purple-500/70 hover:border-purple-400 text-purple-200 hover:text-white font-mono text-xs font-bold shadow-[0_0_15px_rgba(168,85,247,0.3)] transition cursor-pointer active:scale-95"
        >
          <Sparkles className="w-4 h-4 text-purple-300 animate-pulse" />
          <span>MEJORAS CUÁNTICAS ({metaState.voidShards} Esquirlas)</span>
        </button>
      </header>

      {/* Hero Title */}
      <div className="relative z-10 text-center my-3 max-w-2xl mx-auto">
        <h1 className="text-4xl sm:text-6xl font-black font-cyber tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-200 to-indigo-400 filter drop-shadow-[0_0_20px_rgba(0,240,255,0.4)]">
          VOIDCASTER
        </h1>
        <p className="text-xs sm:text-sm font-mono text-slate-400 mt-1">
          Infiltra los sectores estelares, personaliza tu mazo neural y neutraliza la singularidad
        </p>
      </div>

      {/* Auto-Save Alert Banner: Resume Ongoing Run */}
      {hasSavedRun && savedRunData && (
        <div className="relative z-10 w-full max-w-4xl mx-auto my-2 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/90 via-slate-900 to-cyan-950/90 border-2 border-cyan-400 shadow-[0_0_30px_rgba(0,240,255,0.3)] flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-cyan-950 border border-cyan-300 text-cyan-300 shrink-0 shadow">
              <Play className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                  ⚠️ Incursión en Curso Guardada
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-900 border border-cyan-400 text-white">
                  Sector {savedRunData.sectorId} • Piso {savedRunData.floor}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-violet-950 border border-violet-400 text-violet-200">
                  Nivel {savedRunData.level}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-300 mt-0.5">
                Clase: <span className="text-cyan-300 font-bold">{savedRunData.classId}</span> | Nivel: <span className="text-violet-300 font-bold">{savedRunData.level}</span> | HP: <span className="text-rose-400 font-bold">{savedRunData.playerHp}/{savedRunData.playerMaxHp}</span> | Créditos: <span className="text-amber-400 font-bold">{savedRunData.credits}</span> | Mazo: {savedRunData.deck.length} cartas
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={resumeSavedRun}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(0,240,255,0.5)] transition cursor-pointer active:scale-95 flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>CONTINUAR PARTIDA</span>
            </button>
            <button
              onClick={abandonSavedRun}
              className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-rose-500 text-slate-400 hover:text-rose-300 font-mono text-xs transition cursor-pointer"
              title="Descartar partida guardada y empezar de cero"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Class Selector & Dossier Layout */}
      <main className="relative z-10 w-full max-w-4xl mx-auto my-auto py-4 flex flex-col md:flex-row items-stretch gap-6">
        {/* Left Column: 4 Class Selection Tabs */}
        <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-visible pb-2 md:pb-0 w-full md:w-72 shrink-0">
          {CHARACTER_CLASSES.map((cls) => {
            const isSelected = cls.id === selectedClassId;

            return (
              <div
                key={cls.id}
                onClick={() => setSelectedClassId(cls.id)}
                className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer flex items-center gap-3 shrink-0 md:shrink ${
                  isSelected
                    ? 'bg-gradient-to-r from-cyan-950/90 to-slate-900 border-cyan-400 shadow-[0_0_20px_rgba(0,240,255,0.3)] scale-[1.02]'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className={`p-2.5 rounded-lg border ${
                  isSelected ? 'bg-cyan-950 border-cyan-400' : 'bg-slate-900 border-slate-800'
                }`}>
                  {getClassIcon(cls.id)}
                </div>

                <div className="text-left">
                  <div className={`text-sm font-bold font-cyber ${isSelected ? 'text-cyan-300' : 'text-slate-200'}`}>
                    {cls.name}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {cls.archetype}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Selected Class Dossier */}
        <div className="flex-1 p-6 rounded-2xl bg-gradient-to-b from-[#0d1322] to-slate-950 border-2 border-cyan-500/50 shadow-2xl flex flex-col justify-between">
          <div>
            {/* Header Identity & Visual Portrait */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4 gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-cyan-500/60 bg-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.3)] shrink-0 flex items-center justify-center">
                  {/* v4 art pipeline: the two legacy JPGs now live in
                      public/images/classes/ and are found as `.jpg` candidates. */}
                  <ArtImage
                    sources={classArt(selectedClass.avatarImage)}
                    alt={selectedClass.name}
                    className="w-full h-full object-cover"
                    fallback={
                      <div className="flex flex-col items-center justify-center">
                        <div className="p-3 rounded-full bg-slate-900 border border-white/20 animate-pulse">
                          {getClassIcon(selectedClass.id)}
                        </div>
                      </div>
                    }
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />
                </div>

                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">
                    Dossier Operativo
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold font-cyber text-slate-100">
                    {selectedClass.name}
                  </h2>
                  <p className="text-xs font-mono text-slate-400">
                    {selectedClass.title}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-rose-500/40 text-rose-400 font-mono text-xs font-bold">
                  <Heart className="w-3.5 h-3.5" />
                  <span>{selectedClass.maxHp + ((metaState.upgrades['HULL_REINFORCEMENT'] || 0) * 6)} HP</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-cyan-500/40 text-cyan-400 font-mono text-xs font-bold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>+{selectedClass.startingShield + ((metaState.upgrades['SHIELD_CAPACITOR'] || 0) * 4)} Escudo</span>
                </div>
              </div>
            </div>

            {/* Lore Description */}
            <p className="text-xs sm:text-sm font-mono text-slate-300 leading-relaxed mb-4">
              {selectedClass.description}
            </p>

            {/* Equipped Weapon System */}
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 mb-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block mb-1">
                Arma Primaria Equipada (Habilidad Activa):
              </span>
              <div className="flex items-center justify-between">
                <div className="font-bold text-xs sm:text-sm text-slate-100 font-cyber">
                  {selectedClass.weapon.name}
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-300 font-mono text-[10px] border border-amber-500/40">
                  Coste: {selectedClass.weapon.energyCost} Energía
                </span>
              </div>
              <p className="text-xs font-mono text-slate-400 mt-1">
                {selectedClass.weapon.description}
              </p>
            </div>

            {/* Passive Cybernetic Ability */}
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 mb-4">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                Protocolo Pasivo: {selectedClass.passiveName}
              </span>
              <p className="text-xs font-mono text-slate-300">
                {selectedClass.passiveDescription}
              </p>
            </div>

            {/* Difficulty / Corruption / Ascension Selector */}
            <div className="p-4 rounded-xl bg-slate-950/90 border border-amber-500/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Nivel de Corrupción / Ascensión</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/60 text-amber-300 font-mono text-xs font-bold">
                  Multiplicador Esquirlas: x{activeCorruption.shardMultiplier}
                </span>
              </div>

              {/* Corruption Level Buttons (0 to 5) */}
              <div className="grid grid-cols-6 gap-1.5 mb-2.5">
                {CORRUPTION_LEVELS.map((cor) => {
                  const isActive = cor.level === corruptionLevel;
                  return (
                    <button
                      key={cor.level}
                      onClick={() => setCorruptionLevel(cor.level)}
                      className={`py-1.5 rounded-lg font-mono text-xs font-bold border transition ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.6)]'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Nv.{cor.level}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs font-mono text-slate-300">
                <span className="font-bold text-amber-300">{activeCorruption.name}: </span>
                <span>{activeCorruption.description}</span>
              </div>
            </div>
          </div>

          {/* Start Run Action Button */}
          <button
            onClick={() => startRun(selectedClass.id, corruptionLevel)}
            className="w-full mt-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-mono font-bold text-sm tracking-wider shadow-[0_0_25px_rgba(0,240,255,0.4)] transition-all cursor-pointer active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <span>DESPLEGAR EN EL SECTOR I (NV.{corruptionLevel})</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center text-xs font-mono text-slate-500">
        Inspirado en las mecánicas de Dawncaster: Deckbuilding RPG • Adaptación Sci-Fi Cyberpunk
      </footer>
    </div>
  );
};
