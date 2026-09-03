import React from 'react';
import { Cpu, Skull, Heart, Shield, Radio, Sparkles } from 'lucide-react';
import { ArtImage } from '../common/ArtImage';
import { npcArt } from '../../art/artPaths';

interface NpcAvatarProps {
  avatarId?: 'ai_core' | 'smuggler' | 'ripperdoc' | 'med_android' | 'void_entity' | 'broker';
  color?: string;
  name: string;
}

export const NpcAvatar: React.FC<NpcAvatarProps> = ({ avatarId = 'ai_core', color = '#00f0ff', name }) => {
  return (
    <div 
      title={name}
      aria-label={name}
      className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-b from-slate-900 via-slate-950 to-black border-2 p-2 shadow-2xl shrink-0 flex flex-col items-center justify-center overflow-hidden"
      style={{ borderColor: `${color}80`, boxShadow: `0 0 25px ${color}30` }}
    >
      {/* Scanlines */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.45)_50%)] bg-[length:100%_4px] pointer-events-none opacity-50 z-10" />

      {/* Hologram Flicker Lighting */}
      <div 
        className="absolute inset-0 opacity-20 animate-pulse pointer-events-none"
        style={{ backgroundColor: color }}
      />

      {/* Specific NPC Graphic: painted portrait when the art exists (v4),
          the v3 holo-icon otherwise. */}
      <div className="z-0 flex flex-col items-center justify-center">
        {/* When loaded, the portrait anchors to the avatar card (position:relative
            lives on the root), so it fills the frame edge to edge. */}
        <ArtImage
          sources={npcArt(avatarId)}
          alt={name}
          className="absolute inset-0 w-full h-full object-cover"
          fallback={<>
        {avatarId === 'ai_core' && (
          <div className="relative">
            <Cpu className="w-12 h-12 text-cyan-400 filter drop-shadow-[0_0_10px_rgba(0,240,255,0.7)]" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-300 animate-ping" />
          </div>
        )}

        {avatarId === 'smuggler' && (
          <div className="relative">
            <Radio className="w-12 h-12 text-amber-400 filter drop-shadow-[0_0_10px_rgba(245,158,11,0.7)]" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
          </div>
        )}

        {avatarId === 'ripperdoc' && (
          <div className="relative">
            <Heart className="w-12 h-12 text-rose-500 filter drop-shadow-[0_0_10px_rgba(244,63,94,0.7)]" />
            <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping" />
          </div>
        )}

        {avatarId === 'med_android' && (
          <div className="relative">
            <Shield className="w-12 h-12 text-emerald-400 filter drop-shadow-[0_0_10px_rgba(16,185,129,0.7)]" />
            <div className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-emerald-300 animate-ping" />
          </div>
        )}

        {avatarId === 'void_entity' && (
          <div className="relative">
            <Skull className="w-12 h-12 text-purple-400 filter drop-shadow-[0_0_12px_rgba(168,85,247,0.8)] animate-pulse" />
            <Sparkles className="absolute -top-2 -right-2 w-4 h-4 text-purple-300 animate-spin" />
          </div>
        )}
          </>}
        />

        {/* Dynamic Comms Signal Waveform Bars */}
        <div className="flex items-center gap-1 mt-2">
          <span className="w-1 h-2 rounded-full bg-slate-400 animate-pulse" style={{ backgroundColor: color }} />
          <span className="w-1 h-3.5 rounded-full bg-slate-400 animate-pulse delay-75" style={{ backgroundColor: color }} />
          <span className="w-1 h-5 rounded-full bg-slate-400 animate-pulse delay-150" style={{ backgroundColor: color }} />
          <span className="w-1 h-3 rounded-full bg-slate-400 animate-pulse delay-100" style={{ backgroundColor: color }} />
          <span className="w-1 h-1.5 rounded-full bg-slate-400 animate-pulse" style={{ backgroundColor: color }} />
        </div>
      </div>

      {/* Status Live Dot */}
      <div className="absolute top-1.5 left-2 flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: color }} />
        <span className="text-[8px] font-mono tracking-widest text-slate-400 uppercase">COMMS</span>
      </div>
    </div>
  );
};
