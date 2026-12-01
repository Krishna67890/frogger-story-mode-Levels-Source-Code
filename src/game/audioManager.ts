import { App } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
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

declare global {
  interface Window {
    onFroggerAppLifecycle?: (isActive: boolean, isDestroyed?: boolean) => void;
  }
}

class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private musicStarted = false;
  private musicWanted = false;
  private musicPausedByGame = false;
  private fadeFrame: number | null = null;
  private currentFadeLevel = 0;
  private musicMode: MusicMode = 'menu';
  private pulseTimer: number | null = null;
  private pulseStep = 0;

  private nativeActive = true;
  private domVisible = true;
  private pageActive = true;
  private appSuspended = false;
  private released = false;
  private lifecycleInitialized = false;
  private capAppHandle: PluginListenerHandle | null = null;
  private lifecycleCleanup: (() => void) | null = null;
  private unlockCleanup: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initLifecycle();
    }
  }

  initLifecycle(): void {
    if (this.lifecycleInitialized || typeof window === 'undefined') return;
    this.lifecycleInitialized = true;
    this.released = false;
    this.domVisible =
      typeof document !== 'undefined' ? !document.hidden && document.visibilityState !== 'hidden' : true;
    this.pageActive = true;
    this.appSuspended = !(this.nativeActive && this.domVisible && this.pageActive);

    const onVisibilityChange = () => {
      this.domVisible =
        typeof document !== 'undefined'
          ? !document.hidden && document.visibilityState !== 'hidden'
          : true;
      this.recomputeLifecycleState();
    };

    const onPageHide = (e: PageTransitionEvent) => {
      this.pageActive = false;
      this.recomputeLifecycleState();
      if (!e.persisted) {
        this.releaseAll();
      }
    };

    const onPageShow = () => {
      this.released = false;
      this.pageActive = true;
      this.domVisible =
        typeof document !== 'undefined'
          ? !document.hidden && document.visibilityState !== 'hidden'
          : true;
      this.recomputeLifecycleState();
    };

    const onBeforeUnload = () => {
      this.releaseAll();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('beforeunload', onBeforeUnload);

    window.onFroggerAppLifecycle = (isActive: boolean, isDestroyed?: boolean) => {
      if (isDestroyed) {
        this.releaseAll();
        return;
      }
      if (isActive) {
        this.released = false;
        this.pageActive = true;
      }
      this.setNativeActive(Boolean(isActive));
    };

    try {
      const maybePromise = App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          this.released = false;
          this.pageActive = true;
        }
        this.setNativeActive(Boolean(isActive));
      });
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then((handle) => {
            this.capAppHandle = handle;
          })
          .catch(() => {});
      }
    } catch {
      // Non-Capacitor environment
    }

    this.lifecycleCleanup = () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (window.onFroggerAppLifecycle) {
        delete window.onFroggerAppLifecycle;
      }
      if (this.capAppHandle) {
        void this.capAppHandle.remove().catch(() => {});
        this.capAppHandle = null;
      }
    };
  }

  private setNativeActive(active: boolean): void {
    this.nativeActive = active;
    this.recomputeLifecycleState();
  }

  private recomputeLifecycleState(): void {
    if (typeof document !== 'undefined') {
      this.domVisible = !document.hidden && document.visibilityState !== 'hidden';
    }
    const shouldSuspend = !(this.nativeActive && this.domVisible && this.pageActive);
    if (shouldSuspend === this.appSuspended) return;

    this.appSuspended = shouldSuspend;
    if (shouldSuspend) {
      this.handleAppBackground();
    } else {
      this.handleAppForeground();
    }
  }

  private isInactive(): boolean {
    if (typeof document !== 'undefined' && (document.hidden || document.visibilityState === 'hidden')) {
      return true;
    }
    return this.appSuspended || !this.nativeActive || !this.domVisible || !this.pageActive;
  }

  private canPlayMusic(): boolean {
    const d = saveManager.getData();
    return !d.mute && d.music_enabled !== false && d.master_volume > 0 && d.music_volume > 0;
  }

  private canPlaySfx(): boolean {
    const d = saveManager.getData();
    return !d.mute && d.sfx_enabled !== false && d.master_volume > 0 && d.sfx_volume > 0;
  }

  private canPlayAmbient(): boolean {
    const d = saveManager.getData();
    return !d.mute && d.sfx_enabled !== false && d.master_volume > 0 && d.ambient_volume > 0;
  }

  private handleAppBackground(): void {
    this.cancelFade();
    this.clearPulseTimer();
    this.clearUnlockListeners();

    if (this.musicEl && !this.musicEl.paused) {
      try {
        this.musicEl.pause();
      } catch {
        // Ignore pause error
      }
    }

    if (this.sfxBus) {
      try {
        this.sfxBus.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.sfxBus = null;
    }

    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private handleAppForeground(): void {
    if (this.released || this.isInactive()) return;

    const shouldResumeContext =
      this.canPlaySfx() ||
      this.canPlayAmbient() ||
      (this.musicWanted && !this.musicPausedByGame && this.canPlayMusic());

    if (shouldResumeContext && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.musicWanted && !this.musicPausedByGame && this.canPlayMusic()) {
      if (this.musicEl && this.musicStarted) {
        this.applyMusicPlaybackRate();
        if (this.currentFadeLevel < 0.99) {
          this.fadeTo(1.0, 500);
        } else {
          this.applyVolumes();
        }
        if (this.musicEl.paused) {
          this.playMusicElSafely();
        } else {
          this.updateMusicPulseLoop();
        }
      } else {
        this.startMusicFadeIn(this.musicMode);
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.released || this.isInactive()) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.isInactive()) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getSfxDestination(ctx: AudioContext): AudioNode {
    if (!this.sfxBus || this.sfxBus.context !== ctx) {
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 1;
      this.sfxBus.connect(ctx.destination);
    }
    return this.sfxBus;
  }

  private effectiveMusicVolume(): number {
    const d = saveManager.getData();
    if (d.mute || d.music_enabled === false) return 0;
    return Math.max(0, Math.min(1, d.master_volume * d.music_volume * this.currentFadeLevel));
  }

  private effectiveSfxVolume(): number {
    const d = saveManager.getData();
    if (d.mute || d.sfx_enabled === false) return 0;
    return Math.max(0, Math.min(1, d.master_volume * d.sfx_volume));
  }

  private effectiveAmbientVolume(): number {
    const d = saveManager.getData();
    if (d.mute || d.sfx_enabled === false) return 0;
    return Math.max(0, Math.min(1, d.master_volume * d.ambient_volume));
  }

  private applyMusicPlaybackRate(): void {
    if (this.musicEl) {
      this.musicEl.playbackRate =
        this.musicMode === 'final'
          ? 1.12
          : this.musicMode === 'intense'
          ? 1.06
          : this.musicMode === 'victory'
          ? 1.04
          : 1.0;
    }
  }

  setMusicMode(mode: MusicMode): void {
    this.musicMode = mode;
    this.applyMusicPlaybackRate();
    this.updateMusicPulseLoop();
  }

  private clearPulseTimer(): void {
    if (this.pulseTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }

  private cancelFade(): void {
    if (this.fadeFrame !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.fadeFrame);
      this.fadeFrame = null;
    }
  }

  private clearUnlockListeners(): void {
    if (this.unlockCleanup) {
      this.unlockCleanup();
      this.unlockCleanup = null;
    }
  }

  private armAutoplayUnlock(): void {
    if (typeof window === 'undefined' || this.unlockCleanup || this.released) return;
    const unlock = () => {
      this.clearUnlockListeners();
      if (!this.released && !this.isInactive() && this.musicWanted && !this.musicPausedByGame) {
        this.startMusicFadeIn(this.musicMode);
      }
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    this.unlockCleanup = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }

  private playMusicElSafely(): void {
    const el = this.musicEl;
    if (!el || this.released || this.isInactive() || !this.musicWanted || this.musicPausedByGame || !this.canPlayMusic()) {
      return;
    }
    this.applyMusicPlaybackRate();
    el.volume = this.effectiveMusicVolume();
    el.play()
      .then(() => {
        if (
          this.released ||
          this.isInactive() ||
          !this.musicWanted ||
          this.musicPausedByGame ||
          !this.canPlayMusic()
        ) {
          if (this.musicEl && !this.musicEl.paused) {
            this.musicEl.pause();
          }
          return;
        }
        this.musicStarted = true;
        if (this.currentFadeLevel < 0.99) {
          this.fadeTo(1.0, 900);
        } else {
          this.applyVolumes();
        }
        this.updateMusicPulseLoop();
      })
      .catch(() => {
        this.armAutoplayUnlock();
      });
  }

  private updateMusicPulseLoop(): void {
    if (typeof window === 'undefined') return;
    this.clearPulseTimer();
    if (this.released || this.isInactive() || !this.musicWanted || this.musicPausedByGame || !this.canPlayMusic()) {
      return;
    }
    if (this.musicMode === 'intense' || this.musicMode === 'final' || this.musicMode === 'victory') {
      const intervalMs = this.musicMode === 'final' ? 240 : this.musicMode === 'intense' ? 320 : 380;
      this.pulseTimer = window.setInterval(() => {
        if (
          this.released ||
          this.isInactive() ||
          this.musicPausedByGame ||
          !this.musicWanted ||
          !this.musicStarted ||
          !this.canPlayMusic()
        ) {
          return;
        }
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

    if (!this.canPlaySfx() && !this.canPlayAmbient() && this.sfxBus) {
      try {
        this.sfxBus.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.sfxBus = null;
    }

    if (!this.canPlayMusic()) {
      this.cancelFade();
      this.clearPulseTimer();
      if (this.musicEl && !this.musicEl.paused) {
        this.musicEl.pause();
      }
      return;
    }

    if (!this.released && !this.isInactive() && this.musicWanted && !this.musicPausedByGame) {
      if (!this.musicEl || !this.musicStarted) {
        this.startMusicFadeIn(this.musicMode);
      } else if (this.musicEl.paused) {
        if (this.currentFadeLevel <= 0.01) {
          this.currentFadeLevel = 0;
        }
        this.playMusicElSafely();
      } else {
        this.updateMusicPulseLoop();
      }
    }
  }

  startMusicFadeIn(mode?: MusicMode): void {
    if (mode) this.musicMode = mode;
    if (typeof window === 'undefined') return;
    this.initLifecycle();
    this.released = false;
    this.musicWanted = true;
    this.musicPausedByGame = false;

    if (!this.musicEl) {
      this.musicEl = new Audio('/audio/music.wav');
      this.musicEl.loop = true;
      this.musicEl.preload = 'auto';
    }
    this.applyMusicPlaybackRate();

    if (this.isInactive() || !this.canPlayMusic()) {
      this.musicEl.volume = this.effectiveMusicVolume();
      this.clearPulseTimer();
      return;
    }

    if (this.musicStarted && !this.musicEl.paused) {
      // Cancel any prior fade-out animation so returning to menu doesn't silence music
      this.cancelFade();
      if (this.currentFadeLevel < 0.99) {
        this.fadeTo(1.0, 500);
      } else {
        this.applyVolumes();
      }
      this.updateMusicPulseLoop();
      return;
    }

    this.cancelFade();
    if (!this.musicStarted) {
      this.currentFadeLevel = 0;
    }
    this.playMusicElSafely();
  }

  fadeOutMusic(): void {
    this.musicWanted = false;
    this.clearPulseTimer();
    this.clearUnlockListeners();
    if (!this.musicEl || this.musicEl.paused) {
      this.musicStarted = false;
      this.currentFadeLevel = 0;
      return;
    }
    this.fadeTo(0, 700, () => {
      if (this.musicWanted) return;
      if (this.musicEl) {
        this.musicEl.pause();
        this.musicEl.currentTime = 0;
      }
      this.musicStarted = false;
    });
  }

  pauseMusic(): void {
    this.musicPausedByGame = true;
    this.clearPulseTimer();
    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    }
  }

  resumeMusic(): void {
    this.musicPausedByGame = false;
    if (this.released || this.isInactive() || !this.musicWanted || !this.canPlayMusic()) {
      return;
    }
    if (this.musicEl && this.musicStarted && this.musicEl.paused) {
      if (this.currentFadeLevel <= 0.01) {
        this.currentFadeLevel = 1.0;
      }
      this.playMusicElSafely();
    } else if (!this.musicStarted) {
      this.startMusicFadeIn(this.musicMode);
    }
  }

  releaseAll(): void {
    this.released = true;
    this.musicWanted = false;
    this.musicPausedByGame = false;
    this.musicStarted = false;
    this.currentFadeLevel = 0;
    this.cancelFade();
    this.clearPulseTimer();
    this.clearUnlockListeners();

    if (this.musicEl) {
      try {
        this.musicEl.pause();
        this.musicEl.currentTime = 0;
        this.musicEl.removeAttribute('src');
        this.musicEl.load();
      } catch {
        // Ignore teardown errors
      }
      this.musicEl = null;
    }

    if (this.sfxBus) {
      try {
        this.sfxBus.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.sfxBus = null;
    }

    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      try {
        if (ctxToClose.state !== 'closed') {
          void ctxToClose.close().catch(() => {});
        }
      } catch {
        // Ignore close errors
      }
    }
  }

  disposeLifecycleForTests(): void {
    this.releaseAll();
    if (this.lifecycleCleanup) {
      this.lifecycleCleanup();
      this.lifecycleCleanup = null;
    }
    this.lifecycleInitialized = false;
    this.nativeActive = true;
    this.domVisible = true;
    this.pageActive = true;
    this.appSuspended = false;
    this.released = false;
  }

  isAppSuspended(): boolean {
    return this.isInactive();
  }

  getAudioDebugState(): {
    appSuspended: boolean;
    released: boolean;
    musicWanted: boolean;
    musicStarted: boolean;
    musicPausedByGame: boolean;
    musicMode: MusicMode;
    musicPlaying: boolean;
    ctxState: string | null;
  } {
    return {
      appSuspended: this.isInactive(),
      released: this.released,
      musicWanted: this.musicWanted,
      musicStarted: this.musicStarted,
      musicPausedByGame: this.musicPausedByGame,
      musicMode: this.musicMode,
      musicPlaying: Boolean(this.musicEl && !this.musicEl.paused),
      ctxState: this.ctx ? this.ctx.state : null,
    };
  }

  private fadeTo(target: number, durationMs: number, onDone?: () => void): void {
    this.cancelFade();
    const start = this.currentFadeLevel;
    const startTime = performance.now();
    const step = (now: number) => {
      if (this.released || this.isInactive()) {
        this.fadeFrame = null;
        return;
      }
      const t = Math.min(1, (now - startTime) / durationMs);
      this.currentFadeLevel = start + (target - start) * t;
      if (this.musicEl) {
        this.musicEl.volume = this.effectiveMusicVolume();
      }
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
    if (this.released || this.isInactive() || !this.canPlayAmbient()) return;
    const vol = this.effectiveAmbientVolume() * 0.06;
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playNoise(ctx, 0.16, vol, 550);
  }

  playNamedSfx(name: SfxName): void {
    if (this.released || this.isInactive() || !this.canPlaySfx()) return;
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
      if (this.released || this.isInactive()) return;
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
    const dest = this.getSfxDestination(ctx);
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    gain.connect(dest);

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
      hGain.connect(dest);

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
    const dest = this.getSfxDestination(ctx);
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    gain.connect(dest);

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
    const dest = this.getSfxDestination(ctx);
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const start = now + i * stepDur;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + stepDur * 1.6);
      gain.connect(dest);

      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      osc.connect(gain);
      osc.start(start);
      osc.stop(start + stepDur * 1.6);
    });
  }

  private playNoise(ctx: AudioContext, dur: number, vol: number, centerFreq = 900): void {
    const dest = this.getSfxDestination(ctx);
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
    gain.connect(dest);
    source.start();
  }
}

export const audioManager = new AudioManager();
