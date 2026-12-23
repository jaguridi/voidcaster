import React from 'react';
import { ArtImage } from './ArtImage';
import { scene, sectorBackdrop } from '../../art/artPaths';

/** Full-bleed painted background with a legibility gradient; falls back to the sector painting. */
export const Scene: React.FC<{ name?: string; sources?: string[]; sector?: number; shade?: 'left' | 'right' | 'bottom' | 'center'; still?: boolean; position?: string }> = ({ name, sources, sector = 1, shade = 'bottom', still, position }) => {
  const painted = name ? scene(name) : undefined;
  return (
    <>
      <div className={`screen-bg ${still ? '' : 'drift'}`}>
        <ArtImage sources={[...(sources ?? []), ...(painted ? [painted] : []), ...sectorBackdrop(sector)]} alt="" lazy={false} style={position ? { objectPosition: position } : undefined} />
      </div>
      <div className={`screen-shade shade-${shade}`} />
    </>
  );
};
