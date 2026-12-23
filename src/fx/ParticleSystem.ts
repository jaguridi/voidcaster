/**
 * Combat presentation layer: canvas particles, projectiles and floating numbers,
 * plus a small cue channel so DOM figures react on the exact frame of an impact.
 *
 * The engine resolves a card synchronously. This module spreads the picture over
 * time (projectile travel, one beat per hit) without ever feeding back into the
 * rules: nothing here is read by CombatEngine.
 */
import { getPreferences } from '../engine/preferences';
import type { EnergyType, IntentType, StatusEffectType, TargetType } from '../types/game';

export type FXAnchor = { kind: 'enemy'; instanceId: string } | { kind: 'player' };
export type DamageTextKind = 'DAMAGE' | 'CRIT' | 'SHIELD' | 'HEAL' | 'BURN' | 'CORROSION' | 'EVADE' | 'EMP';

/** What the engine announces before it resolves an action. */
export type ActionCue =
  | { kind: 'card'; energy: EnergyType; target: TargetType; targetIds: string[]; damaging: boolean; hits: number }
  | { kind: 'weapon'; energy: EnergyType; targetIds: string[]; damaging: boolean }
  | { kind: 'enemy-act'; instanceId: string; intent: IntentType; hits: number; status?: StatusEffectType }
  | { kind: 'enemy-phase'; instanceId: string; name: string; isBoss: boolean }
  | { kind: 'deploy' };

/** What the stage listens to. `impact` fires when a number lands. */
export type StageCue = ActionCue | { kind: 'impact'; anchor: FXAnchor; type: DamageTextKind; amount: number };

type Tint = readonly [string, string];
const TINT: Record<string, Tint> = {
  KINETIC: ['#ffd9a8', '#ff7a45'], PLASMA: ['#fff0c4', '#ff9a26'], CYBER: ['#e4fbff', '#46cdee'],
  VOID: ['#e9dcff', '#8f5cff'], NEUTRAL: ['#ffffff', '#b9c4cf'], ACID: ['#e6ffd0', '#6fd35a'], HOSTILE: ['#ffd3c2', '#ff4327']
};
const TEXT_STYLE: Record<DamageTextKind, { fill: string; size: number }> = {
  DAMAGE: { fill: '#fff4e4', size: 34 }, CRIT: { fill: '#ffc36b', size: 48 }, SHIELD: { fill: '#a9e4f5', size: 24 },
  HEAL: { fill: '#a5efba', size: 30 }, BURN: { fill: '#ffb14f', size: 27 }, CORROSION: { fill: '#b9ec7f', size: 27 },
  EVADE: { fill: '#dccfff', size: 27 }, EMP: { fill: '#9fe9ff', size: 27 }
};

interface FloatingText { x: number; y: number; vx: number; text: string; fill: string; size: number; age: number; wait: number; life: number; label?: string }
type Shape = 'spark' | 'glow' | 'smoke' | 'ring' | 'shard' | 'hex' | 'plus';
interface Particle { x: number; y: number; vx: number; vy: number; g: number; drag: number; size: number; grow: number; color: string; age: number; wait: number; life: number; shape: Shape; spin: number; rot: number }
interface Beam { x1: number; y1: number; x2: number; y2: number; tint: Tint; style: 'tracer' | 'orb' | 'arc' | 'tendril'; age: number; wait: number; life: number; bend: number; seed: number }
interface ResolvedPoint { x: number; y: number; resolved: boolean }

const MAX_PARTICLES = 512, MAX_TEXTS = 40, MAX_BEAMS = 24;
const TRAVEL_MS = 150, HIT_GAP_MS = 95;
const escapeAttr = (value: string): string => value.replace(/["\\]/g, '\\$&');
const rand = (a: number, b: number) => a + Math.random() * (b - a);

class ParticleFXEngine {
  private texts: FloatingText[] = [];
  private particles: Particle[] = [];
  private beams: Beam[] = [];
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private raf: number | null = null;
  private last = 0;
  private listeners = new Set<(cue: StageCue) => void>();
  private sprites = new Map<string, HTMLCanvasElement>();
  /** Beats already spent on each combatant during the current synchronous action. */
  private beat = new Map<string, number>();
  private leadIn = 0;
  private batchOpen = false;

  public setCanvas(canvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    if (canvas) { this.ctx = canvas.getContext('2d'); return; }
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.ctx = null;
    this.texts = []; this.particles = []; this.beams = [];
    this.beat.clear(); this.leadIn = 0;
  }

  /** Subscribe the DOM stage to cues. Returns the unsubscribe function. */
  public on(listener: (cue: StageCue) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  public getDiagnostics() {
    return { particles: this.particles.length, texts: this.texts.length, beams: this.beams.length, running: this.raf !== null };
  }

  private get active(): boolean { return !!this.canvas && getPreferences().motion; }
  /** Backing-store pixels per CSS pixel. */
  private get unit(): number {
    const c = this.canvas as (HTMLCanvasElement & { clientWidth?: number }) | null;
    return c && c.clientWidth ? c.width / c.clientWidth : 1;
  }

  /** The engine resolves one action synchronously; every call in it shares a batch. */
  private openBatch() {
    if (this.batchOpen) return;
    this.batchOpen = true;
    this.beat.clear();
    this.leadIn = 0;
    queueMicrotask(() => { this.batchOpen = false; });
  }

  private emit(cue: StageCue, delay = 0) {
    if (!this.listeners.size) return;
    const send = () => this.listeners.forEach(l => l(cue));
    if (delay <= 0) send(); else setTimeout(send, delay);
  }

  public resolveAnchor(anchor: FXAnchor | undefined, fallbackX: number, fallbackY: number): ResolvedPoint {
    const fallback = { x: fallbackX, y: fallbackY, resolved: false };
    if (!anchor || typeof document === 'undefined' || !this.canvas) return fallback;
    const el = document.querySelector(anchor.kind === 'enemy' ? `[data-enemy-id="${escapeAttr(anchor.instanceId)}"]` : '[data-player-anchor]');
    if (!el) return fallback;
    const rect = el.getBoundingClientRect();
    if (!rect.width && !rect.height) return fallback;
    const box = this.canvas.getBoundingClientRect();
    const k = box.width ? this.canvas.width / box.width : 1;
    return { x: (rect.left + rect.width / 2 - box.left) * k, y: (rect.top + rect.height * .46 - box.top) * k, resolved: true };
  }

  // ---- Engine-facing API -----------------------------------------------------

  /** Announces an action: draws its projectile and lets figures wind up. */
  public cue(cue: ActionCue) {
    this.openBatch();
    const speed = getPreferences().speed;
    if ((cue.kind === 'card' || cue.kind === 'weapon') && cue.damaging) {
      this.leadIn = TRAVEL_MS / speed;
      const hits = cue.kind === 'card' ? cue.hits : 1;
      for (const id of cue.targetIds) for (let h = 0; h < Math.min(hits, 6); h++) {
        this.projectile({ kind: 'player' }, { kind: 'enemy', instanceId: id }, cue.energy, h * HIT_GAP_MS / speed, cue.kind === 'weapon');
      }
    }
    if (cue.kind === 'enemy-act' && cue.intent === 'ATTACK') {
      this.leadIn = (TRAVEL_MS + 60) / speed;
      const style = cue.status === 'BURN' ? 'PLASMA' : cue.status === 'SHOCK' ? 'CYBER' : cue.status === 'CORROSION' ? 'ACID' : 'HOSTILE';
      for (let h = 0; h < Math.min(cue.hits, 6); h++) {
        this.projectile({ kind: 'enemy', instanceId: cue.instanceId }, { kind: 'player' }, style, 60 / speed + h * HIT_GAP_MS / speed, false);
      }
    }
    if (cue.kind === 'enemy-phase') {
      const p = this.resolveAnchor({ kind: 'enemy', instanceId: cue.instanceId }, 200, 160);
      this.ring(p.x, p.y, '#ff6240', 260, 620); this.burst(p.x, p.y, TINT.HOSTILE, 34, 1.5);
    }
    this.emit(cue);
  }

  public addDamageText(x: number, y: number, amount: number | string, type: DamageTextKind, anchor?: FXAnchor, anchorOffsetY = 0) {
    this.openBatch();
    const key = !anchor ? 'free' : anchor.kind === 'player' ? 'player' : anchor.instanceId;
    const n = this.beat.get(key) ?? 0;
    this.beat.set(key, n + 1);
    const wait = this.leadIn + n * (HIT_GAP_MS / getPreferences().speed);
    if (anchor) this.emit({ kind: 'impact', anchor, type, amount: Number(amount) || 0 }, wait);
    if (!this.active) return;

    const point = this.resolveAnchor(anchor, x, y);
    const u = this.unit, value = Number(amount);
    const text = !Number.isFinite(value) ? String(amount)
      : type === 'EVADE' ? 'Esquiva' : type === 'SHIELD' ? `Bloquea ${value}` : type === 'HEAL' ? `+${value}`
        : type === 'BURN' ? `Quemadura ${value}` : type === 'CORROSION' ? `Corrosión ${value}` : type === 'EMP' ? `EMP ${value}` : `${value}`;
    const style = (TEXT_STYLE[type] ?? TEXT_STYLE.DAMAGE);
    const hostile = anchor?.kind === 'player' && (type === 'DAMAGE' || type === 'CRIT');
    if (this.texts.length >= MAX_TEXTS) this.texts.shift();
    // Simultaneous hits fan out sideways, and words also climb, so a flurry stays readable.
    const lane = [0, 1, -1, 2, -2][n % 5], word = !/^[+-]?\d+$/.test(text);
    this.texts.push({
      x: point.x + (lane * (word ? 34 : 44) + rand(-7, 7)) * u, y: point.y + (point.resolved ? anchorOffsetY * u * 1.6 - 34 * u : 0) - (word ? (n % 4) * 31 * u : 0), vx: lane * 9 * u,
      text, fill: hostile ? '#ff8468' : style.fill, size: (style.size + (type === 'DAMAGE' ? Math.min(14, value || 0) : 0)) * u, age: 0, wait, life: 1050
    });
    const big = type === 'CRIT';
    if (type === 'DAMAGE' || big) {
      this.burst(point.x, point.y, hostile ? TINT.HOSTILE : TINT.KINETIC, big ? 26 : 13, big ? 1.4 : 1, wait);
      this.ring(point.x, point.y, hostile ? '#ff6a4d' : '#ffd9a8', big ? 130 : 74, 300, wait);
    } else if (type === 'SHIELD') this.hexes(point.x, point.y, '#a9e4f5', 6, wait);
    else if (type === 'HEAL') this.pluses(point.x, point.y, '#a5efba', wait);
    else if (type === 'BURN') this.burst(point.x, point.y, TINT.PLASMA, 12, .7, wait, -160);
    else if (type === 'CORROSION') this.burst(point.x, point.y, TINT.ACID, 12, .6, wait, 220);
    this.start();
  }

  /** Small floating caption (statuses gained). Purely presentational. */
  public addLabel(text: string, fill: string, anchor: FXAnchor, slot = 0) {
    if (!this.active) return;
    const p = this.resolveAnchor(anchor, 200, 200), u = this.unit;
    if (!p.resolved) return;
    if (this.texts.length >= MAX_TEXTS) this.texts.shift();
    const label = anchor.kind === 'player' ? 'player' : anchor.instanceId;
    if (this.texts.some(t => t.label === label && t.text === text && t.age < 400)) return;
    const row = Math.max(slot, this.texts.filter(t => t.label === label).length);
    this.texts.push({ x: p.x, y: p.y + (50 + (row % 4) * 25) * u, vx: 0, text, fill, size: 19 * u, age: 0, wait: 260 + slot * 90, life: 1250, label });
    this.start();
  }

  public spawnImpactSparks(x: number, y: number, color: string, count = 14) {
    if (!this.active) return;
    this.burst(x, y, ['#ffffff', color], count, 1);
    this.start();
  }

  public spawnShieldRipple(x: number, y: number, color = '#92d8ec', anchor?: FXAnchor) {
    if (!this.active) return;
    const p = this.resolveAnchor(anchor, x, y);
    this.ring(p.x, p.y, color, 150, 480);
    this.hexes(p.x, p.y, color, 10);
    this.start();
  }

  public spawnLaserBeam(startX: number, startY: number, endX: number, endY: number, color = '#92d8ec', startAnchor?: FXAnchor, endAnchor?: FXAnchor) {
    if (!this.active) return;
    const a = this.resolveAnchor(startAnchor, startX, startY), b = this.resolveAnchor(endAnchor, endX, endY);
    this.pushBeam({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, tint: ['#ffffff', color], style: 'tracer', age: 0, wait: 0, life: 220, bend: 0, seed: Math.random() });
  }

  /** Disintegration of a defeated figure, triggered by the stage. */
  public spawnDeath(anchor: FXAnchor, big: boolean) {
    if (!this.active) return;
    const p = this.resolveAnchor(anchor, 200, 200);
    const u = this.unit;
    this.ring(p.x, p.y, '#ffe2bd', big ? 420 : 210, big ? 760 : 460);
    this.burst(p.x, p.y, TINT.PLASMA, big ? 70 : 30, big ? 2 : 1.4);
    for (let i = 0; i < (big ? 46 : 20); i++) this.push({
      x: p.x + rand(-60, 60) * u, y: p.y + rand(-90, 90) * u, vx: rand(-190, 190) * u, vy: rand(-260, 40) * u, g: 520 * u, drag: .8,
      size: rand(3, big ? 13 : 9) * u, grow: 0, color: Math.random() > .5 ? '#8a7a68' : '#4b5560', age: 0, wait: 0, life: rand(500, 1000), shape: 'shard', spin: rand(-9, 9), rot: rand(0, 6)
    });
    for (let i = 0; i < 9; i++) this.push({
      x: p.x + rand(-50, 50) * u, y: p.y + rand(-60, 90) * u, vx: rand(-30, 30) * u, vy: rand(-70, -20) * u, g: 0, drag: .5,
      size: rand(30, 60) * u, grow: 60 * u, color: '#5a4a44', age: 0, wait: i * 25, life: 900, shape: 'smoke', spin: 0, rot: 0
    });
    this.start();
  }

  // ---- Emitters ----------------------------------------------------------------

  private push(p: Particle) { if (this.particles.length < MAX_PARTICLES) this.particles.push(p); }
  private pushBeam(b: Beam) { if (this.beams.length >= MAX_BEAMS) this.beams.shift(); this.beams.push(b); this.start(); }

  private projectile(from: FXAnchor, to: FXAnchor, style: string, wait: number, heavy: boolean) {
    if (!this.active) return;
    const a = this.resolveAnchor(from, 200, 520), b = this.resolveAnchor(to, 200, 160), u = this.unit;
    if (!a.resolved || !b.resolved) return;
    const tint = TINT[style] ?? TINT.NEUTRAL;
    const kind: Beam['style'] = style === 'PLASMA' || style === 'ACID' ? 'orb' : style === 'CYBER' ? 'arc' : style === 'VOID' ? 'tendril' : 'tracer';
    const spread = () => rand(-18, 18) * u;
    const n = kind === 'tendril' ? 3 : 1;
    for (let i = 0; i < n; i++) this.pushBeam({
      x1: a.x + spread(), y1: a.y + spread(), x2: b.x + spread(), y2: b.y + spread(), tint, style: kind, age: 0, wait: wait + i * 18,
      life: (kind === 'arc' ? 230 : kind === 'tendril' ? 300 : TRAVEL_MS + 40) * (heavy ? 1.25 : 1), bend: kind === 'tendril' ? rand(-170, 170) * u : kind === 'orb' ? -46 * u : 0, seed: Math.random() * 99
    });
    this.push({ x: a.x, y: a.y, vx: 0, vy: 0, g: 0, drag: 0, size: (heavy ? 74 : 46) * u, grow: 0, color: tint[1], age: 0, wait, life: 130, shape: 'glow', spin: 0, rot: 0 });
  }

  private burst(x: number, y: number, tint: Tint, count: number, power: number, wait = 0, gravity = 420) {
    const u = this.unit;
    this.push({ x, y, vx: 0, vy: 0, g: 0, drag: 0, size: 74 * power * u, grow: 0, color: tint[1], age: 0, wait, life: 170, shape: 'glow', spin: 0, rot: 0 });
    for (let i = 0; i < Math.min(count, MAX_PARTICLES); i++) {
      const a = rand(0, Math.PI * 2), v = rand(90, 430) * power * u;
      this.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * u, g: gravity * u, drag: 2.6, size: rand(1.2, 3) * u, grow: 0, color: tint[Math.random() > .55 ? 0 : 1], age: 0, wait, life: rand(240, 620), shape: 'spark', spin: 0, rot: 0 });
    }
  }
  private ring(x: number, y: number, color: string, radius: number, life: number, wait = 0) {
    this.push({ x, y, vx: 0, vy: 0, g: 0, drag: 0, size: 8 * this.unit, grow: radius * this.unit / (life / 1000), color, age: 0, wait, life, shape: 'ring', spin: 0, rot: 0 });
  }
  private hexes(x: number, y: number, color: string, count: number, wait = 0) {
    const u = this.unit;
    for (let i = 0; i < count; i++) this.push({ x: x + rand(-66, 66) * u, y: y + rand(-84, 84) * u, vx: 0, vy: rand(-50, -14) * u, g: 0, drag: .4, size: rand(8, 20) * u, grow: 0, color, age: 0, wait: wait + i * 14, life: rand(360, 640), shape: 'hex', spin: 0, rot: 0 });
  }
  private pluses(x: number, y: number, color: string, wait = 0) {
    const u = this.unit;
    for (let i = 0; i < 9; i++) this.push({ x: x + rand(-54, 54) * u, y: y + rand(-10, 90) * u, vx: 0, vy: rand(-130, -60) * u, g: 0, drag: .3, size: rand(5, 10) * u, grow: 0, color, age: 0, wait: wait + i * 26, life: rand(500, 850), shape: 'plus', spin: 0, rot: 0 });
  }

  // ---- Loop ----------------------------------------------------------------------

  private start() {
    if (this.raf !== null || !this.canvas) return;
    this.last = 0;
    const loop = (now: number) => {
      const dt = this.last ? Math.min(120, now - this.last) : 16;
      this.last = now;
      this.render(dt);
      this.raf = this.beams.length || this.particles.length || this.texts.length ? requestAnimationFrame(loop) : null;
      if (this.raf === null && this.canvas) this.ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Soft round light, pre-rendered once per colour (canvas shadows are far slower). */
  private sprite(color: string): HTMLCanvasElement {
    let s = this.sprites.get(color);
    if (!s) {
      s = document.createElement('canvas');
      s.width = s.height = 64;
      const c = s.getContext('2d')!;
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, color); g.addColorStop(.35, color + '88'); g.addColorStop(1, color + '00');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      this.sprites.set(color, s);
    }
    return s;
  }

  private render(dt: number) {
    const ctx = this.ctx;
    if (!this.canvas || !ctx) return;
    const u = this.unit, s = dt / 1000;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    this.beams = this.beams.filter(b => {
      if (b.wait > 0) { b.wait -= dt; return true; }
      b.age += dt;
      if (b.age >= b.life) return false;
      this.drawBeam(ctx, b, u);
      return true;
    });

    this.particles = this.particles.filter(p => {
      if (p.wait > 0) { p.wait -= dt; return true; }
      p.age += dt;
      if (p.age >= p.life) return false;
      const damp = Math.max(0, 1 - p.drag * s);
      p.vx *= damp; p.vy = p.vy * damp + p.g * s;
      p.x += p.vx * s; p.y += p.vy * s; p.size += p.grow * s; p.rot += p.spin * s;
      const k = 1 - p.age / p.life;
      ctx.globalAlpha = p.shape === 'smoke' ? k * .16 : p.shape === 'hex' ? k * .8 : k;
      ctx.strokeStyle = ctx.fillStyle = p.color;
      switch (p.shape) {
        case 'glow': case 'smoke': ctx.drawImage(this.sprite(p.color), p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); break;
        case 'spark':
          ctx.lineWidth = p.size * k + .4;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.stroke(); break;
        case 'ring':
          ctx.lineWidth = 7 * k * u + .5;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.2832); ctx.stroke(); break;
        case 'shard':
          ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.moveTo(-p.size, p.size * .4); ctx.lineTo(0, -p.size); ctx.lineTo(p.size * .8, p.size * .6); ctx.fill(); ctx.restore(); break;
        case 'hex':
          ctx.lineWidth = 1.6 * u; ctx.beginPath();
          for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(p.x + Math.cos(a) * p.size, p.y + Math.sin(a) * p.size); }
          ctx.stroke(); break;
        case 'plus':
          ctx.lineWidth = p.size * .42; ctx.beginPath();
          ctx.moveTo(p.x - p.size, p.y); ctx.lineTo(p.x + p.size, p.y); ctx.moveTo(p.x, p.y - p.size); ctx.lineTo(p.x, p.y + p.size); ctx.stroke(); break;
      }
      return true;
    });
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    this.texts = this.texts.filter(t => {
      if (t.wait > 0) { t.wait -= dt; return true; }
      t.age += dt;
      if (t.age >= t.life) return false;
      const p = t.age / t.life;
      const pop = p < .1 ? .5 + p * 8 : p < .2 ? 1.3 - (p - .1) * 3 : 1;
      ctx.globalAlpha = p > .62 ? 1 - (p - .62) / .38 : 1;
      ctx.font = `800 ${t.size * pop}px Oxanium, 'Segoe UI', sans-serif`;
      const y = Math.max(t.size, t.y - (1 - Math.pow(1 - p, 3)) * 74 * u);
      const half = ctx.measureText(t.text).width / 2 + 8;
      const x = Math.max(half, Math.min(this.canvas!.width - half, t.x + t.vx * p));
      ctx.lineWidth = t.size * .2; ctx.strokeStyle = 'rgba(5,7,11,.92)';
      ctx.strokeText(t.text, x, y);
      ctx.fillStyle = t.fill; ctx.fillText(t.text, x, y);
      return true;
    });
    ctx.restore();
  }

  private drawBeam(ctx: CanvasRenderingContext2D, b: Beam, u: number) {
    const p = b.age / b.life, dx = b.x2 - b.x1, dy = b.y2 - b.y1;
    const at = (t: number) => {
      const k = 4 * t * (1 - t) * b.bend, len = Math.hypot(dx, dy) || 1;
      return [b.x1 + dx * t - dy / len * k, b.y1 + dy * t + dx / len * k] as const;
    };
    const path = (from: number, to: number, steps: number) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) { const [x, y] = at(from + (to - from) * i / steps); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    };
    if (b.style === 'arc') {
      ctx.globalAlpha = Math.random() > .25 ? 1 - p : .3;
      for (const [color, width] of [[b.tint[1], 6], [b.tint[0], 2]] as const) {
        ctx.strokeStyle = color; ctx.lineWidth = width * u;
        ctx.beginPath(); ctx.moveTo(b.x1, b.y1);
        for (let i = 1; i < 11; i++) { const [x, y] = at(i / 11); ctx.lineTo(x + rand(-16, 16) * u, y + rand(-16, 16) * u); }
        ctx.lineTo(b.x2, b.y2); ctx.stroke();
      }
      return;
    }
    const head = Math.min(1, p * 1.15), tail = Math.max(0, head - (b.style === 'tendril' ? .62 : b.style === 'orb' ? .3 : .4));
    ctx.globalAlpha = p > .8 ? (1 - p) * 5 : 1;
    ctx.strokeStyle = b.tint[1]; ctx.lineWidth = (b.style === 'orb' ? 13 : 7) * u; path(tail, head, 14); ctx.stroke();
    ctx.strokeStyle = b.tint[0]; ctx.lineWidth = (b.style === 'orb' ? 5 : 2.6) * u; path(tail + (head - tail) * .3, head, 10); ctx.stroke();
    const [hx, hy] = at(head), r = (b.style === 'orb' ? 40 : 20) * u;
    ctx.drawImage(this.sprite(b.tint[1]), hx - r, hy - r, r * 2, r * 2);
  }
}

export const ParticleFX = new ParticleFXEngine();
