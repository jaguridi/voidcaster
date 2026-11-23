import React from 'react';

interface SectorBackdropProps {
  sectorId: number;
  voidExposure?: number;
}

/** The v3 procedural scenes: the fallback when no painted backdrop exists. */
const ProceduralBackdrop: React.FC<SectorBackdropProps> = ({ sectorId }) => {
  return (
    <>
      {sectorId === 1 && (
        /* SECTOR 1: STARSHIP REACTOR CORE & ENGINE ROOM */
        <div className="absolute inset-0 bg-gradient-to-b from-[#020914] via-[#051121] to-[#010408]">
          {/* Cyan Energy Shaft / Reactor Conduits */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-full bg-[radial-gradient(ellipse_at_top,_rgba(0,240,255,0.18)_0%,_rgba(0,240,255,0.03)_50%,_transparent_80%)] blur-2xl" />

          {/* Perspective Industrial Grid & Floor Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#00f0ff0d_1px,transparent_1px),linear-gradient(to_bottom,#00f0ff0d_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] opacity-70" />

          {/* Starship Girders & Reactor Columns */}
          <svg className="absolute inset-0 w-full h-full opacity-35" preserveAspectRatio="none" viewBox="0 0 1000 600">
            {/* Ambient Conduits */}
            <line x1="150" y1="0" x2="150" y2="600" stroke="#00f0ff" strokeWidth="2" strokeDasharray="10 15" opacity="0.4" />
            <line x1="850" y1="0" x2="850" y2="600" stroke="#00f0ff" strokeWidth="2" strokeDasharray="10 15" opacity="0.4" />
            
            {/* Huge Diagonal Girders */}
            <line x1="0" y1="50" x2="350" y2="600" stroke="#0ea5e9" strokeWidth="3" opacity="0.25" />
            <line x1="1000" y1="50" x2="650" y2="600" stroke="#0ea5e9" strokeWidth="3" opacity="0.25" />

            {/* Central Reactor Core Silhouette */}
            <circle cx="500" cy="180" r="140" fill="none" stroke="#00f0ff" strokeWidth="1.5" opacity="0.3" strokeDasharray="6 8" />
            <circle cx="500" cy="180" r="90" fill="rgba(0, 240, 255, 0.05)" stroke="#38bdf8" strokeWidth="2" opacity="0.5" />
            <circle cx="500" cy="180" r="30" fill="#00f0ff" opacity="0.3" filter="blur(8px)" />

            {/* Horizontal Catwalk Bars */}
            <line x1="0" y1="420" x2="1000" y2="420" stroke="#0284c7" strokeWidth="2" opacity="0.3" />
            <line x1="0" y1="425" x2="1000" y2="425" stroke="#f59e0b" strokeWidth="1" strokeDasharray="15 15" opacity="0.35" />
          </svg>

          {/* Steaming Vent Vapor Glow */}
          <div className="absolute bottom-0 left-10 w-96 h-64 bg-cyan-500/10 rounded-full filter blur-3xl animate-pulse" />
          <div className="absolute bottom-0 right-10 w-96 h-64 bg-blue-500/10 rounded-full filter blur-3xl animate-pulse" />
        </div>
      )}

      {sectorId === 2 && (
        /* SECTOR 2: NEON UNDERCITY SLUMS & MEGASTRUCTURE */
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0312] via-[#0f0718] to-[#040108]">
          {/* Magenta & Amber Neon Street Glows */}
          <div className="absolute -top-10 left-1/4 w-[500px] h-[500px] bg-[radial-gradient(circle,_rgba(244,63,94,0.18)_0%,_transparent_70%)] blur-3xl" />
          <div className="absolute top-1/3 right-1/4 w-[450px] h-[450px] bg-[radial-gradient(circle,_rgba(245,158,11,0.15)_0%,_transparent_70%)] blur-3xl" />

          {/* Undercity Megastructure Silhouettes */}
          <svg className="absolute inset-0 w-full h-full opacity-40" preserveAspectRatio="none" viewBox="0 0 1000 600">
            {/* Distant Skyscrapers */}
            <rect x="60" y="80" width="110" height="520" fill="#120824" stroke="#f43f5e" strokeWidth="1" opacity="0.4" />
            <rect x="210" y="140" width="80" height="460" fill="#150a2b" stroke="#a855f7" strokeWidth="1" opacity="0.3" />
            <rect x="730" y="110" width="120" height="490" fill="#120824" stroke="#eab308" strokeWidth="1" opacity="0.4" />
            <rect x="880" y="60" width="90" height="540" fill="#170c30" stroke="#f43f5e" strokeWidth="1" opacity="0.35" />

            {/* Neon Kanji / Tech Signs */}
            <rect x="90" y="120" width="50" height="15" fill="#f43f5e" opacity="0.5" />
            <rect x="90" y="150" width="35" height="12" fill="#00f0ff" opacity="0.5" />
            <rect x="760" y="160" width="60" height="18" fill="#eab308" opacity="0.5" />
            <rect x="760" y="200" width="45" height="14" fill="#a855f7" opacity="0.5" />

            {/* Monorail Highway Cables */}
            <path d="M0,320 Q500,370 1000,310" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="8 6" opacity="0.5" />
            <path d="M0,335 Q500,385 1000,325" fill="none" stroke="#00f0ff" strokeWidth="1" opacity="0.3" />
            <path d="M0,450 Q500,470 1000,440" fill="none" stroke="#64748b" strokeWidth="2" opacity="0.2" />
          </svg>

          {/* Rain / Atmospheric Fog Simulation */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,0.5)_100%)]" />
          <div className="absolute bottom-0 w-full h-40 bg-gradient-to-t from-purple-950/30 to-transparent" />
        </div>
      )}

      {sectorId === 3 && (
        /* SECTOR 3: THE DYSON SINGULARITY / VOID EVENT HORIZON */
        <div className="absolute inset-0 bg-gradient-to-b from-[#090014] via-[#080210] to-[#010005]">
          {/* Cosmic Singularity Gravitational Lens & Ultraviolet Accretion Disk */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[radial-gradient(circle,_rgba(168,85,247,0.25)_0%,_rgba(99,102,241,0.12)_40%,_transparent_75%)] blur-3xl animate-pulse" />
          
          <svg className="absolute inset-0 w-full h-full opacity-45" preserveAspectRatio="none" viewBox="0 0 1000 600">
            {/* Precursor Dyson Superstructure Arcs */}
            <ellipse cx="500" cy="220" rx="360" ry="110" fill="none" stroke="#a855f7" strokeWidth="2.5" opacity="0.5" strokeDasharray="12 8" />
            <ellipse cx="500" cy="220" rx="280" ry="80" fill="none" stroke="#c084fc" strokeWidth="1.5" opacity="0.6" strokeDasharray="4 6" />
            
            {/* Black Hole Event Horizon (Pure Darkness with Radiant Rim) */}
            <ellipse cx="500" cy="220" rx="160" ry="50" fill="#000000" stroke="#f43f5e" strokeWidth="3" opacity="0.8" />
            <ellipse cx="500" cy="220" rx="120" ry="38" fill="#000000" stroke="#ffffff" strokeWidth="1" opacity="0.9" />

            {/* Entropic Gravitational Flux Rays */}
            <line x1="500" y1="0" x2="500" y2="600" stroke="#a855f7" strokeWidth="1.5" strokeDasharray="15 20" opacity="0.4" />
            <line x1="200" y1="0" x2="450" y2="220" stroke="#6366f1" strokeWidth="1" opacity="0.3" />
            <line x1="800" y1="0" x2="550" y2="220" stroke="#6366f1" strokeWidth="1" opacity="0.3" />

            {/* Dark Matter Asteroid Fragments */}
            <polygon points="180,180 195,190 185,205 170,195" fill="#1e1b4b" stroke="#a855f7" strokeWidth="1" opacity="0.6" />
            <polygon points="820,240 840,250 835,270 810,255" fill="#1e1b4b" stroke="#c084fc" strokeWidth="1" opacity="0.6" />
            <polygon points="320,380 335,390 325,405 315,395" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1" opacity="0.5" />
          </svg>

          {/* Deep Space Starfield & Cosmic Void Glow */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_rgba(79,70,229,0.15)_0%,_transparent_70%)]" />
        </div>
      )}
    </>
  );
};

export const SectorBackdrop: React.FC<SectorBackdropProps> = ({ sectorId, voidExposure = 0 }) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
      {/* Sector-specific procedural environment (Reactor Core / Neon Undercity / Dyson Singularity) */}
      <ProceduralBackdrop sectorId={sectorId} />

      {/* Subtle violet cosmic-horror vignette that intensifies with voluntary Void Exposure */}
      {voidExposure > 0 && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: Math.min(0.45, voidExposure * 0.14),
            background:
              'radial-gradient(ellipse at 50% 25%, transparent 35%, rgba(126, 34, 206, 0.38) 85%, rgba(15, 4, 30, 0.72) 100%)'
          }}
        />
      )}

      {/* Subtle vignette for strong card and enemy contrast */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(2,5,10,0.65)_100%)]" />

      {/* Subtle CRT scanline overlay across all backdrops */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.35)_50%)] bg-[length:100%_4px] opacity-30" />
    </div>
  );
};
