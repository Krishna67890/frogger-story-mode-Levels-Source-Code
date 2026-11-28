import { saveManager } from './saveManager';

export type SfxName =
  | 'hop'
  | 'land'
  | 'crossing'
  | 'death'
  | 'life_lost'
  | 'coin'
  | 'special_coin'
  | 'traffic'
  | 'collision'
  | 'splash'
  | 'checkpoint'
  | 'powerup'
  | 'level_start'
  | 'level_complete'
  | 'unlock'
  | 'achievement'
  | 'mission_complete'
  | 'game_over'
  | 'victory'
  | 'shoot'
  | 'shoot_power'
  | 'hit_enemy'
  | 'enemy_detect'
  | 'enemy_attack'
  | 'enemy_death'
  | 'boss_intro'
  | 'boss_attack'
  | 'boss_defeat'
  | 'explosion'
  | 'click';

export type MusicMode = 'menu' | 'gameplay' | 'intense' | 'final' | 'victory';

class AudioManager {
  private ctx: AudioContext | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private musicStarted = false;
  private musicPaused = false;
  private fadeFrame: number | null = null;
  private currentFadeLevel = 0;
  private musicMode: MusicMode = 'menu';
  private pulseTimer: number | null = null;
  private pulseStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private effectiveMusicVolume(): number {
    const d = saveManager.getData();
    if (d.mute) return 0;
    return Math.max(0, Math.min(1, d.master_volume * d.music_volume * this.currentFadeLevel));
  }

  private effectiveSfxVolume(): number {
    const d = saveManager.getData();
    if (d.mute) return 0;
    return Math.max(0, Math.min(1, d.master_volume * d.sfx_volume));
  }

  private effectiveAmbientVolume(): number {
    const d = saveManager.getData();
    if (d.mute) return 0;
    return Math.max(0, Math.min(1, d.master_volume * d.ambient_volume));
  }

  setMusicMode(mode: MusicMode): void {
    this.musicMode = mode;
    if (this.musicEl) {
      // Subtle tempo/pitch feel on intense/final modes where browser supports it
      this.musicEl.playbackRate =
        mode === 'final' ? 1.12 : mode === 'intense' ? 1.06 : mode === 'victory' ? 1.04 : 1.0;
    }
    this.updateMusicPulseLoop();
  }

  private updateMusicPulseLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (this.musicMode === 'intense' || this.musicMode === 'final' || this.musicMode === 'victory') {
      const intervalMs = this.musicMode === 'final' ? 240 : this.musicMode === 'intense' ? 320 : 380;
      this.pulseTimer = window.setInterval(() => {
        if (this.musicPaused || !this.musicStarted) return;
        const vol = this.effectiveMusicVolume() * 0.08;
        if (vol <= 0.002) return;
        const ctx = this.ensureContext();
        if (!ctx) return;
        const scale =
          this.musicMode === 'victory'
            ? [523.25, 659.25, 783.99, 1046.5]
            : this.musicMode === 'final'
            ? [146.83, 174.61, 220.0, 261.63]
            : [130.81, 164.81, 196.0, 220.0];
        const freq = scale[this.pulseStep++ % scale.length];
        this.playTone(ctx, freq, 0.14, vol, 0.25, 'triangle');
      }, intervalMs);
    }
  }

  applyVolumes(): void {
    if (this.musicEl) {
      this.musicEl.volume = this.effectiveMusicVolume();
    }
  }

  startMusicFadeIn(mode?: MusicMode): void {
    if (mode) this.musicMode = mode;
    if (typeof window === 'undefined') return;
    if (!this.musicEl) {
      this.musicEl = new Audio('/audio/music.wav');
      this.musicEl.loop = true;
      this.musicEl.preload = 'auto';
    }
    this.setMusicMode(this.musicMode);

    if (this.musicStarted && !this.musicEl.paused) {
      this.applyVolumes();
      return;
    }

    this.musicPaused = false;
    this.currentFadeLevel = 0;
    this.musicEl.volume = 0;
    this.musicEl
      .play()
      .then(() => {
        this.musicStarted = true;
        this.fadeTo(1.0, 900);
        this.updateMusicPulseLoop();
      })
      .catch(() => {
        const unlock = () => {
          window.removeEventListener('pointerdown', unlock);
          window.removeEventListener('keydown', unlock);
          if (!this.musicPaused) {
            this.startMusicFadeIn();
          }
        };
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
      });
  }

  fadeOutMusic(): void {
    if (this.pulseTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (!this.musicEl || this.musicEl.paused) return;
    this.fadeTo(0, 700, () => {
      if (this.musicEl) {
        this.musicEl.pause();
        this.musicEl.currentTime = 0;
      }
      this.musicStarted = false;
    });
  }

  pauseMusic(): void {
    this.musicPaused = true;
    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    }
  }

  resumeMusic(): void {
    this.musicPaused = false;
    if (this.musicEl && this.musicStarted && this.musicEl.paused) {
      this.applyVolumes();
      this.musicEl.play().catch(() => {});
    }
  }

  private fadeTo(target: number, durationMs: number, onDone?: () => void): void {
    if (this.fadeFrame !== null) {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeFrame = null;
    }
    const start = this.currentFadeLevel;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      this.currentFadeLevel = start + (target - start) * t;
      this.applyVolumes();
      if (t < 1) {
        this.fadeFrame = requestAnimationFrame(step);
      } else {
        this.fadeFrame = null;
        onDone?.();
      }
    };
    this.fadeFrame = requestAnimationFrame(step);
  }

  playRiverAmbienceTick(): void {
    const vol = this.effectiveAmbientVolume() * 0.06;
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playNoise(ctx, 0.16, vol, 550);
  }

  playNamedSfx(name: SfxName): void {
    const vol = this.effectiveSfxVolume();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (name) {
      case 'hop':
        this.playSweep(ctx, 420, 740, 0.075, 0.28 * vol, 'sine');
        break;
      case 'land':
        this.playSweep(ctx, 240, 150, 0.05, 0.14 * vol, 'triangle');
        break;
      case 'crossing':
        this.playTone(ctx, 740, 0.09, 0.16 * vol, 0.3);
        break;
      case 'coin':
        this.playArp(ctx, [987.77, 1318.51], 0.07, 0.24 * vol, 'triangle');
        break;
      case 'special_coin':
        this.playArp(ctx, [1046.5, 1318.51, 1567.98, 2093.0], 0.075, 0.28 * vol, 'triangle');
        break;
      case 'traffic':
        this.playNoise(ctx, 0.12, 0.08 * vol, 1200);
        break;
      case 'collision':
      case 'death':
        this.playSweep(ctx, 220, 68, 0.32, 0.34 * vol, 'sawtooth');
        this.playNoise(ctx, 0.18, 0.2 * vol, 400);
        break;
      case 'life_lost':
        this.playArp(ctx, [392.0, 311.13, 246.94], 0.11, 0.26 * vol, 'triangle');
        break;
      case 'splash':
        this.playNoise(ctx, 0.35, 0.28 * vol, 900);
        this.playSweep(ctx, 360, 140, 0.2, 0.18 * vol, 'sine');
        break;
      case 'checkpoint':
        this.playArp(ctx, [523.25, 659.25, 783.99], 0.09, 0.24 * vol, 'sine');
        break;
      case 'powerup':
        this.playArp(ctx, [587.33, 739.99, 880.0, 1174.66], 0.065, 0.26 * vol, 'triangle');
        break;
      case 'level_start':
        this.playArp(ctx, [392.0, 523.25, 659.25], 0.08, 0.22 * vol, 'triangle');
        break;
      case 'level_complete':
        this.playArp(ctx, [523.25, 659.25, 783.99, 1046.5], 0.09, 0.28 * vol, 'triangle');
        break;
      case 'unlock':
        this.playArp(ctx, [659.25, 880.0, 1174.66], 0.08, 0.25 * vol, 'sine');
        break;
      case 'achievement':
        this.playArp(ctx, [783.99, 987.77, 1174.66, 1567.98], 0.09, 0.3 * vol, 'triangle');
        break;
      case 'mission_complete':
        this.playArp(ctx, [587.33, 880.0, 1174.66], 0.09, 0.28 * vol, 'sine');
        break;
      case 'game_over':
        this.playArp(ctx, [392.0, 349.23, 311.13, 261.63], 0.16, 0.28 * vol, 'sawtooth');
        break;
      case 'victory':
        this.playArp(ctx, [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98], 0.1, 0.32 * vol, 'triangle');
        break;
      case 'shoot':
        this.playSweep(ctx, 880, 340, 0.08, 0.2 * vol, 'triangle');
        break;
      case 'shoot_power':
        this.playSweep(ctx, 640, 180, 0.14, 0.28 * vol, 'sawtooth');
        this.playTone(ctx, 980, 0.08, 0.14 * vol, 0.2, 'square');
        break;
      case 'hit_enemy':
        this.playSweep(ctx, 380, 140, 0.075, 0.22 * vol, 'square');
        break;
      case 'enemy_detect':
        this.playArp(ctx, [520, 780], 0.045, 0.14 * vol, 'sine');
        break;
      case 'enemy_attack':
        this.playSweep(ctx, 500, 210, 0.11, 0.18 * vol, 'sawtooth');
        break;
      case 'enemy_death':
        this.playSweep(ctx, 320, 75, 0.2, 0.26 * vol, 'sawtooth');
        this.playNoise(ctx, 0.14, 0.18 * vol, 650);
        break;
      case 'boss_intro':
        this.playArp(ctx, [146.83, 174.61, 220.0, 293.66], 0.12, 0.3 * vol, 'sawtooth');
        break;
      case 'boss_attack':
        this.playSweep(ctx, 340, 110, 0.18, 0.24 * vol, 'sawtooth');
        break;
      case 'boss_defeat':
        this.playArp(ctx, [261.63, 392.0, 523.25, 783.99, 1046.5], 0.11, 0.32 * vol, 'triangle');
        this.playNoise(ctx, 0.38, 0.24 * vol, 450);
        break;
      case 'explosion':
        this.playNoise(ctx, 0.28, 0.26 * vol, 320);
        this.playSweep(ctx, 180, 48, 0.26, 0.25 * vol, 'sawtooth');
        break;
      case 'click':
        this.playTone(ctx, 480, 0.045, 0.22 * vol, 0);
        break;
    }
  }

  triggerHaptic(ms = 14): void {
    try {
      const d = saveManager.getData();
      if (!d.touch_controls?.vibration_enabled) return;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore vibration API restrictions
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    dur: number,
    vol: number,
    harmonic: number,
    wave: OscillatorType = 'sine'
  ): void {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + dur);

    if (harmonic > 0) {
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(vol * harmonic * 0.5, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      hGain.connect(ctx.destination);

      const hOsc = ctx.createOscillator();
      hOsc.type = 'triangle';
      hOsc.frequency.setValueAtTime(freq * 2, now);
      hOsc.connect(hGain);
      hOsc.start(now);
      hOsc.stop(now + dur);
    }
  }

  private playSweep(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    dur: number,
    vol: number,
    wave: OscillatorType
  ): void {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + dur);
  }

  private playArp(
    ctx: AudioContext,
    notes: number[],
    stepDur: number,
    vol: number,
    wave: OscillatorType
  ): void {
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const start = now + i * stepDur;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + stepDur * 1.6);
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      osc.connect(gain);
      osc.start(start);
      osc.stop(start + stepDur * 1.6);
    });
  }

  private playNoise(ctx: AudioContext, dur: number, vol: number, centerFreq = 900): void {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = 1 - i / length;
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerFreq;

    const gain = ctx.createGain();
    gain.gain.value = vol;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }
}

export const audioManager = new AudioManager();
