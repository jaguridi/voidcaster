/**
 * Canvas Particle & Floating Text FX System for High-Octane Sci-Fi Combat
 */

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
  alpha: number;
  vy: number;
  vx: number;
  lifetime: number;
  maxLifetime: number;
  isCrit?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  shape: 'circle' | 'spark' | 'ring';
}

export interface BeamFX {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: string;
  width: number;
  alpha: number;
  lifetime: number;
}

class ParticleFXEngine {
  private floatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];
  private beams: BeamFX[] = [];
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private animFrameId: number | null = null;

  public setCanvas(canvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    if (canvas) {
      this.ctx = canvas.getContext('2d');
      this.startLoop();
    } else {
      this.stopLoop();
      this.ctx = null;
    }
  }

  public addDamageText(
    x: number, 
    y: number, 
    amount: number | string, 
    type: 'DAMAGE' | 'CRIT' | 'SHIELD' | 'HEAL' | 'BURN' | 'CORROSION' | 'EVADE' | 'EMP'
  ) {
    let color = '#ef4444';
    let fontSize = 26;
    let isCrit = false;
    let text = `${amount}`;

    switch (type) {
      case 'CRIT':
        color = '#ff0055';
        fontSize = 34;
        isCrit = true;
        text = `CRIT -${amount}!`;
        break;
      case 'SHIELD':
        color = '#00f0ff';
        fontSize = 24;
        text = `ABSORB ${amount}`;
        break;
      case 'HEAL':
        color = '#10b981';
        fontSize = 26;
        text = `+${amount} HP`;
        break;
      case 'BURN':
        color = '#f59e0b';
        fontSize = 22;
        text = `BURN -${amount}`;
        break;
      case 'CORROSION':
        color = '#39ff14';
        fontSize = 22;
        text = `NANITE -${amount}`;
        break;
      case 'EVADE':
        color = '#ffffff';
        fontSize = 28;
        text = `EVADED!`;
        break;
      case 'EMP':
        color = '#eab308';
        fontSize = 24;
        text = `EMP -${amount}`;
        break;
      default:
        text = `-${amount}`;
        break;
    }

    this.floatingTexts.push({
      id: Math.random().toString(36).substring(7),
      x: x + (Math.random() * 40 - 20),
      y: y + (Math.random() * 20 - 10),
      text,
      color,
      fontSize,
      alpha: 1.0,
      vy: -1.8 - Math.random() * 1.2,
      vx: (Math.random() - 0.5) * 1.5,
      lifetime: 0,
      maxLifetime: 60,
      isCrit
    });

    // Spawn sparks at the location
    this.spawnImpactSparks(x, y, color, isCrit ? 24 : 12);
  }

  public spawnImpactSparks(x: number, y: number, color: string, count: number = 14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        color,
        alpha: 1.0,
        decay: 0.025 + Math.random() * 0.03,
        shape: Math.random() > 0.4 ? 'spark' : 'circle'
      });
    }
  }

  public spawnShieldRipple(x: number, y: number, color: string = '#00f0ff') {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 15,
      color,
      alpha: 0.9,
      decay: 0.035,
      shape: 'ring'
    });
  }

  public spawnLaserBeam(startX: number, startY: number, endX: number, endY: number, color: string = '#00f0ff') {
    this.beams.push({
      startX,
      startY,
      endX,
      endY,
      color,
      width: 4,
      alpha: 1.0,
      lifetime: 10
    });
    this.spawnImpactSparks(endX, endY, color, 16);
  }

  private startLoop() {
    if (this.animFrameId !== null) return;
    const loop = () => {
      this.updateAndRender();
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  private stopLoop() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  private updateAndRender() {
    if (!this.canvas || !this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Render Laser Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const beam = this.beams[i];
      ctx.save();
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = beam.width;
      ctx.globalAlpha = beam.alpha;
      ctx.shadowColor = beam.color;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(beam.startX, beam.startY);
      ctx.lineTo(beam.endX, beam.endY);
      ctx.stroke();

      // Inner white hot core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = beam.width * 0.4;
      ctx.beginPath();
      ctx.moveTo(beam.startX, beam.startY);
      ctx.lineTo(beam.endX, beam.endY);
      ctx.stroke();
      ctx.restore();

      beam.alpha -= 0.1;
      beam.lifetime--;
      if (beam.lifetime <= 0 || beam.alpha <= 0) {
        this.beams.splice(i, 1);
      }
    }

    // Render Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
        ctx.stroke();
      } else if (p.shape === 'ring') {
        p.size += 4;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Render Floating Text
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.x += ft.vx;
      ft.y += ft.vy;
      ft.lifetime++;
      ft.alpha = 1 - (ft.lifetime / ft.maxLifetime);

      if (ft.lifetime >= ft.maxLifetime || ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.font = `${ft.isCrit ? '900' : '700'} ${ft.fontSize}px 'Rajdhani', sans-serif`;
      ctx.textAlign = 'center';

      // Text glow outline
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = ft.isCrit ? 18 : 10;
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);

      // Inner white text for high contrast pop
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}

export const ParticleFX = new ParticleFXEngine();
