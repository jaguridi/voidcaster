import React from 'react';
import { DOCK_VOICE } from '../../data/prologue';
import { npcArt } from '../../art/artPaths';
import { ArtImage } from '../common/ArtImage';

/** The voice of the dock and, apart from it, the plain rule it wants you to learn. */
export const DockVoice: React.FC<{ voice?: string; hint: string }> = ({ voice, hint }) => (
  <aside className={`dock-voice frame rise ${voice ? '' : 'plain'}`} aria-live="polite">
    {voice && <><ArtImage sources={npcArt(DOCK_VOICE.avatar)} alt="" lazy={false} /><p className="dock-line"><b>{DOCK_VOICE.name}</b>«{voice}»</p></>}
    <p className="dock-hint">{hint}</p>
  </aside>
);
