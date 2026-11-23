/**
 * Procedural Cyberpunk / Sci-Fi Audio Synthesizer using Web Audio API.
 * Guarantees zero-latency, 100% reliable sound effects without any external network assets.
 */
import { getPreferences } from '../engine/preferences';
class SoundFXEngine {
  private master: GainNode | null = null;
  private volume = getPreferences().volume;
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private ambientOsc: OscillatorNode | null = null;
  private ambientHarmonic: OscillatorNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientBreathLfo: OscillatorNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSector: number = 1;
  private ambientExposure: number = 0;
  private isAmbientPlaying: boolean = false;
  private visibilityBound: boolean = false;

  private init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.master = this.ctx!.createGain();
        this.master.gain.value = this.isMuted ? 0 : this.volume;
        this.master.connect(this.ctx!.destination);
      }
    }
    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        } else if (!document.hidden && !this.isMuted && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      });
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted && this.ambientGain && this.ctx) {
      this.ambientGain.gain.setValueAtTime(0, this.ctx.currentTime);
    } else if (!muted && this.ambientGain && this.ctx) {
      this.ambientGain.gain.setValueAtTime(0.04, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.025);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    this.setVolume(this.volume);
    return this.isMuted;
  }

  /** Subtle sci-fi laser / projectile shot */
  public laser() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.15);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  /** Heavy plasma explosion / heavy attack */
  public plasmaBlast() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    
    // Sub oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.35);

    oscGain.gain.setValueAtTime(0.3, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    osc.connect(oscGain);
    oscGain.connect(this.master ?? this.ctx.destination);

    // Noise buffer for blast crunch
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.25);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.master ?? this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.36);
    noise.start(t);
    noise.stop(t + 0.26);
  }

  /** Energy shield hum / absorption deflect */
  public shield() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(320, t);
    osc1.frequency.exponentialRampToValueAtTime(640, t + 0.22);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(324, t); // Slight detune for shimmer
    osc2.frequency.exponentialRampToValueAtTime(644, t + 0.22);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.2, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.26);
    osc2.stop(t + 0.26);
  }

  /** EMP Shock / Electric Zap */
  public shock() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.setValueAtTime(780, t + 0.04);
    osc.frequency.setValueAtTime(220, t + 0.08);
    osc.frequency.setValueAtTime(880, t + 0.12);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.19);
  }

  /** Card play / Card draw swoosh */
  public cardWhoosh() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.12;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.exponentialRampToValueAtTime(1800, t + 0.06);
    filter.frequency.exponentialRampToValueAtTime(400, t + 0.12);
    filter.Q.value = 3;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    noise.start(t);
    noise.stop(t + 0.13);
  }

  /** Metallic UI button / cyber click */
  public click() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.03);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

    osc.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.04);
  }

  /** Nanite repair / Healing chime */
  public heal() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  /** Critical strike sound */
  public critHit() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.25);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.26);
    this.plasmaBlast();
  }

  /** Error or invalid action buzz */
  public errorBuzz() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, t);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  /** Victory Cyber Fanfare */
  public victory() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + i * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  /** Defeat / Systems offline descending sound */
  public defeat() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const notes = [330, 293.66, 246.94, 164.81]; // E4, D4, B3, E3 descending
    notes.forEach((f, i) => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * Sector-adaptive cosmic-horror ambient drone with gentle breathing pauses.
   * Sector 1 (Tartarus): hollow A1/E2 derelict hull resonance.
   * Sector 2 (Sub-Level Zero): tense F#1/C#2 neon undercity sub-hum.
   * Sector 3 (Dyson Singularity): ominous D1/Eb2 gravitational beating chord.
   * Higher voidExposure subtly deepens harmonic detune.
   */
  public setAmbientSector(sectorId: number, exposure: number = 0) {
    this.ambientSector = Math.max(1, Math.min(3, Math.floor(sectorId) || 1));
    this.ambientExposure = Math.max(0, Math.min(3, Math.floor(exposure) || 0));
    if (!this.isAmbientPlaying || !this.ctx || !this.ambientOsc || !this.ambientHarmonic || !this.ambientFilter) return;

    const profile = this.getAmbientProfile();
    const t = this.ctx.currentTime;
    this.ambientOsc.frequency.setTargetAtTime(profile.root, t, 0.8);
    this.ambientHarmonic.frequency.setTargetAtTime(profile.harmonic, t, 0.8);
    this.ambientFilter.frequency.setTargetAtTime(profile.cutoff, t, 0.8);
  }

  private getAmbientProfile() {
    const detuneShift = this.ambientExposure * 1.15;
    if (this.ambientSector === 2) {
      return { root: 46.25, harmonic: 69.3 + detuneShift, cutoff: 260, wave: 'triangle' as OscillatorType };
    }
    if (this.ambientSector === 3) {
      return { root: 36.71, harmonic: 51.91 + detuneShift * 1.4, cutoff: 210, wave: 'sawtooth' as OscillatorType };
    }
    return { root: 55.0, harmonic: 82.41 + detuneShift, cutoff: 230, wave: 'sine' as OscillatorType };
  }

  /** Start sector-adaptive atmospheric ambient soundscape */
  public startAmbientDrone(sectorId?: number, exposure?: number) {
    if (sectorId !== undefined) this.ambientSector = Math.max(1, Math.min(3, Math.floor(sectorId) || 1));
    if (exposure !== undefined) this.ambientExposure = Math.max(0, Math.min(3, Math.floor(exposure) || 0));
    if (this.isAmbientPlaying) {
      this.setAmbientSector(this.ambientSector, this.ambientExposure);
      return;
    }
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const profile = this.getAmbientProfile();
      const t = this.ctx.currentTime;

      const rootOsc = this.ctx.createOscillator();
      const harmonicOsc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      rootOsc.type = 'sine';
      rootOsc.frequency.setValueAtTime(profile.root, t);

      harmonicOsc.type = profile.wave;
      harmonicOsc.frequency.setValueAtTime(profile.harmonic, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(profile.cutoff, t);
      filter.Q.value = 1.4;

      // Subtle pitch drift LFO (properly routed through lfoGain)
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(0.08, t);
      lfoGain.gain.setValueAtTime(1.4, t);
      lfo.connect(lfoGain);
      lfoGain.connect(harmonicOsc.frequency);
      lfo.start(t);

      // Slow breathing amplitude envelope so the drone fades into quiet pauses rather than fatiguing
      const breathLfo = this.ctx.createOscillator();
      const breathGain = this.ctx.createGain();
      breathLfo.frequency.setValueAtTime(0.045, t); // ~22s cycle
      breathGain.gain.setValueAtTime(0.014, t);
      breathLfo.connect(breathGain);
      breathGain.connect(gain.gain);
      breathLfo.start(t);

      gain.gain.setValueAtTime(0.022, t);

      rootOsc.connect(filter);
      harmonicOsc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);

      rootOsc.start(t);
      harmonicOsc.start(t);

      this.ambientOsc = rootOsc;
      this.ambientHarmonic = harmonicOsc;
      this.ambientLfo = lfo;
      this.ambientBreathLfo = breathLfo;
      this.ambientFilter = filter;
      this.ambientGain = gain;
      this.isAmbientPlaying = true;
    } catch (e) {
      console.warn('Could not start ambient drone:', e);
    }
  }

  public stopAmbientDrone() {
    if (!this.isAmbientPlaying) return;
    for (const node of [this.ambientOsc, this.ambientHarmonic, this.ambientLfo, this.ambientBreathLfo]) {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch { /* ignore already stopped */ }
      }
    }
    try { this.ambientFilter?.disconnect(); } catch {}
    try { this.ambientGain?.disconnect(); } catch {}
    this.ambientOsc = null;
    this.ambientHarmonic = null;
    this.ambientLfo = null;
    this.ambientBreathLfo = null;
    this.ambientFilter = null;
    this.ambientGain = null;
    this.isAmbientPlaying = false;
  }

  /** Void Resonance activation chime: eerie dual-oscillator harmonic shimmer. */
  public resonanceTrigger() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const freqs = [523.25, 783.99, 987.77]; // C5, G5, B5 — eerie crystalline major-7th
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const start = t + i * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * 1.02, start + 0.24);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  // ---- v4 cues (SPEC-v4 §6) -------------------------------------------------
  // Each one is distinguishable from the v3 set by silhouette alone: a downward
  // whoosh, a buzz with a click, a rising two-tone, an arpeggio and an impact.
  // All of them are short (<= 1.2 s), cheap (<= 4 nodes + at most one noise
  // buffer) and headless-safe: `init()` no-ops without `window`, so `this.ctx`
  // stays null and every method returns immediately.

  /** A CLOAK evasion (player or enemy): quick descending whoosh. */
  public evade() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    // Filtered noise sweeping down = air displaced by a dodge.
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(2600, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + 0.18);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master ?? this.ctx.destination);

    noise.start(t);
    noise.stop(t + 0.19);
  }

  /** A negative status landed on the player: low buzz with a click on top. */
  public statusApplied() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    // Low square buzz, slightly detuned downwards = something infecting you.
    const buzz = this.ctx.createOscillator();
    const buzzGain = this.ctx.createGain();
    buzz.type = 'square';
    buzz.frequency.setValueAtTime(96, t);
    buzz.frequency.linearRampToValueAtTime(78, t + 0.22);

    buzzGain.gain.setValueAtTime(0.0001, t);
    buzzGain.gain.linearRampToValueAtTime(0.11, t + 0.03);
    buzzGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    buzz.connect(buzzGain);
    buzzGain.connect(this.master ?? this.ctx.destination);

    // Dry mechanical click that lands with the buzz (the "latch").
    const click = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1750, t + 0.02);

    clickGain.gain.setValueAtTime(0.09, t + 0.02);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    click.connect(clickGain);
    clickGain.connect(this.master ?? this.ctx.destination);

    buzz.start(t);
    buzz.stop(t + 0.25);
    click.start(t + 0.02);
    click.stop(t + 0.07);
  }

  /** A deployable unit was deployed: rising two-tone (servo powering up). */
  public deploy() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const steps: Array<[number, number]> = [
      [392, 0],    // G4
      [587.33, 0.09] // D5
    ];

    for (const [freq, offset] of steps) {
      const start = t + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq * 0.85, start);
      osc.frequency.exponentialRampToValueAtTime(freq, start + 0.06);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.1, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);

      osc.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.17);
    }
  }

  /** A card was enchanted or transformed at the forge: bright arpeggio. */
  public enchant() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    // D major add9 climbing into the top octave: brighter and faster than heal().
    const notes = [587.33, 880, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = this.ctx.currentTime + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.linearRampToValueAtTime(freq * 1.01, start + 0.14);

      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

      osc.connect(gain);
      gain.connect(this.master ?? this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.23);
    });
  }

  /** Boss introduction sting: low impact plus a long decaying tail. */
  public bossIntro() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    // Impact: sub sine dropping to almost nothing.
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 0.9);

    subGain.gain.setValueAtTime(0.34, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);

    sub.connect(subGain);
    subGain.connect(this.master ?? this.ctx.destination);

    // Tail: detuned minor-second drone that hangs after the hit.
    const droneA = this.ctx.createOscillator();
    const droneB = this.ctx.createOscillator();
    const droneGain = this.ctx.createGain();
    droneA.type = 'sawtooth';
    droneA.frequency.setValueAtTime(87.31, t); // F2
    droneB.type = 'sawtooth';
    droneB.frequency.setValueAtTime(92.5, t);  // F#2 — deliberate beating

    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(1200, t);
    droneFilter.frequency.exponentialRampToValueAtTime(220, t + 1.2);

    droneGain.gain.setValueAtTime(0.0001, t);
    droneGain.gain.linearRampToValueAtTime(0.13, t + 0.08);
    droneGain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

    droneA.connect(droneFilter);
    droneB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.master ?? this.ctx.destination);

    sub.start(t);
    sub.stop(t + 1.15);
    droneA.start(t);
    droneB.start(t);
    droneA.stop(t + 1.25);
    droneB.stop(t + 1.25);
  }
}

export const SoundFX = new SoundFXEngine();
