import React, { useEffect, useRef } from 'react';
import { ParticleFX } from '../../fx/ParticleSystem';

export const ParticleCanvas: React.FC = () => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const fit = () => {
      const k = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * k);
      canvas.height = Math.round(canvas.clientHeight * k);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    ParticleFX.setCanvas(canvas);
    return () => { observer.disconnect(); ParticleFX.setCanvas(null); };
  }, []);
  return <canvas ref={ref} className="fx-canvas" aria-hidden="true" />;
};
