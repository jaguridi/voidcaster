import React, { useEffect, useRef } from 'react';
import { ParticleFX } from '../../fx/ParticleSystem';

export const ParticleCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Handle canvas sizing
    const updateSize = () => {
      if (canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    ParticleFX.setCanvas(canvas);

    return () => {
      window.removeEventListener('resize', updateSize);
      ParticleFX.setCanvas(null);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-30"
    />
  );
};
