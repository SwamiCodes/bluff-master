import { useSettingsStore } from '../../stores/settingsStore';

export type SoundCue =
  | 'shuffle'
  | 'deal'
  | 'select'
  | 'deselect'
  | 'slide'
  | 'land'
  | 'button'
  | 'pass'
  | 'challenge'
  | 'flip'
  | 'collect'
  | 'timer_warning'
  | 'victory';

export type HapticKind = 'select' | 'play' | 'challenge' | 'victory';

const GAIN_DEFAULTS = {
  master: 0.75,
  effects: 0.65,
  music: 0.2,
} as const;

const MAX_CONCURRENT_CUES = 4;
const DEAL_MIN_INTERVAL_MS = 45;
const DEFAULT_CUE_COOLDOWN_MS = 32;

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  select: 10,
  play: 16,
  challenge: [18, 35, 22],
  victory: [20, 40, 20, 40, 35],
};

/**
 * Centralized Procedural Audio & Haptics Service (ANIMATIONS.md §11).
 * - Synthesizes realistic paper-card and felt-table acoustics via Web Audio API.
 * - Zero external CDN dependencies.
 * - Respects approved defaults: Sound Effects ON, Background Music OFF, Vibration optional.
 * - Unlocks AudioContext only after an appropriate user gesture.
 * - Immediately stops channels on mute or document backgrounding.
 * - Rate-limits bursts and deduplicates cues by optional `cueKey`.
 */
class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private effectsGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private unlocked = false;
  private activeVoiceCount = 0;
  private lastCueTime = new Map<SoundCue, number>();
  private seenCueKeys = new Set<string>();
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicOscillators: OscillatorNode[] = [];
  private musicStep = 0;
  private listenersAttached = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.attachLifecycleListeners();
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public unlockFromGesture(): void {
    if (typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        this.unlocked = true;
        this.syncSettings();
      });
    } else {
      this.unlocked = true;
      this.syncSettings();
    }
  }

  public syncSettings(): void {
    const { soundEffects, backgroundMusic } = useSettingsStore.getState();
    const isHidden = typeof document !== 'undefined' && document.hidden;

    if (this.effectsGain && this.ctx) {
      this.effectsGain.gain.setTargetAtTime(
        soundEffects && !isHidden ? GAIN_DEFAULTS.effects : 0,
        this.ctx.currentTime,
        0.015,
      );
    }

    if (backgroundMusic && !isHidden && this.unlocked) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  public play(cue: SoundCue, cueKey?: string): boolean {
    const { soundEffects } = useSettingsStore.getState();
    if (!soundEffects) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    if (cueKey) {
      if (this.seenCueKeys.has(cueKey)) return false;
      this.seenCueKeys.add(cueKey);
      if (this.seenCueKeys.size > 160) {
        const first = this.seenCueKeys.values().next().value;
        if (first) this.seenCueKeys.delete(first);
      }
    }

    const nowMs = Date.now();
    const minInterval = cue === 'deal' ? DEAL_MIN_INTERVAL_MS : DEFAULT_CUE_COOLDOWN_MS;
    const prevMs = this.lastCueTime.get(cue) ?? 0;
    if (nowMs - prevMs < minInterval) return false;
    if (this.activeVoiceCount >= MAX_CONCURRENT_CUES) return false;

    const ctx = this.ctx;
    if (!ctx || !this.effectsGain || !this.unlocked) return false;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.lastCueTime.set(cue, nowMs);
    this.synthesizeCue(ctx, this.effectsGain, cue);
    return true;
  }

  public vibrate(kind: HapticKind): boolean {
    const { vibration } = useSettingsStore.getState();
    if (!vibration) return false;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return false;
    }
    try {
      return navigator.vibrate(HAPTIC_PATTERNS[kind]);
    } catch {
      return false;
    }
  }

  public stopAll(): void {
    this.stopMusicLoop();
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    const AudioCtx: typeof AudioContext | undefined =
      typeof window.AudioContext === 'function'
        ? window.AudioContext
        : (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = GAIN_DEFAULTS.master;
      master.connect(ctx.destination);

      const effects = ctx.createGain();
      effects.gain.value = useSettingsStore.getState().soundEffects ? GAIN_DEFAULTS.effects : 0;
      effects.connect(master);

      const music = ctx.createGain();
      music.gain.value = 0;
      music.connect(master);

      this.ctx = ctx;
      this.masterGain = master;
      this.effectsGain = effects;
      this.musicGain = music;
      this.noiseBuffer = this.createPaperNoiseBuffer(ctx);
      return ctx;
    } catch {
      return null;
    }
  }

  private createPaperNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise for realistic paper/linen card stock texture
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
    }
    return buffer;
  }

  private trackVoice(durationSec: number): void {
    this.activeVoiceCount += 1;
    setTimeout(
      () => {
        this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
      },
      Math.ceil(durationSec * 1000) + 20,
    );
  }

  private triggerNoiseBurst(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number,
    durationSec: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(60, freqEnd),
        startTime + durationSec,
      );
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.012, durationSec * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    src.connect(filter);
    filter.connect(env);
    env.connect(dest);

    src.start(startTime);
    src.stop(startTime + durationSec + 0.02);
  }

  private triggerTone(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number,
    durationSec: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + durationSec);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.01, durationSec * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(env);
    env.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }

  private synthesizeCue(ctx: AudioContext, dest: AudioNode, cue: SoundCue): void {
    const t = ctx.currentTime;

    switch (cue) {
      case 'select': {
        this.trackVoice(0.06);
        this.triggerNoiseBurst(ctx, dest, t, 0.042, 'bandpass', 2500, 1800, 2.2, 0.34);
        this.triggerTone(ctx, dest, t, 0.032, 'triangle', 560, 320, 0.09);
        break;
      }

      case 'deselect': {
        this.trackVoice(0.055);
        this.triggerNoiseBurst(ctx, dest, t, 0.038, 'bandpass', 1600, 1100, 2.0, 0.24);
        this.triggerTone(ctx, dest, t, 0.03, 'triangle', 380, 240, 0.07);
        break;
      }

      case 'button': {
        this.trackVoice(0.04);
        this.triggerTone(ctx, dest, t, 0.028, 'sine', 520, 280, 0.08);
        this.triggerNoiseBurst(ctx, dest, t, 0.02, 'highpass', 1800, 1400, 1.0, 0.1);
        break;
      }

      case 'deal': {
        this.trackVoice(0.07);
        const jitter = 0.92 + Math.random() * 0.16;
        this.triggerNoiseBurst(
          ctx,
          dest,
          t,
          0.055,
          'bandpass',
          2200 * jitter,
          3400 * jitter,
          1.6,
          0.26,
        );
        break;
      }

      case 'slide': {
        this.trackVoice(0.12);
        this.triggerNoiseBurst(ctx, dest, t, 0.11, 'bandpass', 1100, 2400, 1.4, 0.28);
        break;
      }

      case 'land': {
        this.trackVoice(0.09);
        // Soft felt table thump + linen card slap
        this.triggerTone(ctx, dest, t, 0.075, 'sine', 165, 68, 0.24);
        this.triggerNoiseBurst(ctx, dest, t, 0.05, 'bandpass', 1400, 700, 1.8, 0.25);
        break;
      }

      case 'shuffle': {
        this.trackVoice(0.46);
        // Realistic riffle cascade of 8 staggered paper-edge flicks + settling thump
        for (let i = 0; i < 8; i += 1) {
          const offset = i * 0.042;
          const freq = 1800 + (i % 3) * 420;
          this.triggerNoiseBurst(ctx, dest, t + offset, 0.048, 'bandpass', freq, freq * 0.72, 2.4, 0.22);
        }
        this.triggerTone(ctx, dest, t + 0.36, 0.08, 'sine', 140, 62, 0.16);
        break;
      }

      case 'pass': {
        this.trackVoice(0.08);
        this.triggerTone(ctx, dest, t, 0.035, 'triangle', 340, 220, 0.1);
        this.triggerNoiseBurst(ctx, dest, t + 0.01, 0.03, 'lowpass', 900, 500, 1.2, 0.12);
        break;
      }

      case 'challenge': {
        this.trackVoice(0.24);
        // Restrained acoustic tension accent + crisp card snap
        this.triggerTone(ctx, dest, t, 0.18, 'triangle', 293.66, 277.18, 0.16); // D4 -> C#4 subtle tension
        this.triggerTone(ctx, dest, t + 0.02, 0.2, 'sine', 440, 415.3, 0.12);
        this.triggerNoiseBurst(ctx, dest, t, 0.05, 'bandpass', 2400, 1500, 2.0, 0.22);
        break;
      }

      case 'flip': {
        this.trackVoice(0.09);
        this.triggerNoiseBurst(ctx, dest, t, 0.068, 'bandpass', 2800, 1350, 2.2, 0.32);
        this.triggerTone(ctx, dest, t + 0.015, 0.045, 'sine', 210, 110, 0.11);
        break;
      }

      case 'collect': {
        this.trackVoice(0.32);
        // Felt sweep + gathered card stack settle
        this.triggerNoiseBurst(ctx, dest, t, 0.22, 'bandpass', 900, 2200, 1.3, 0.24);
        this.triggerNoiseBurst(ctx, dest, t + 0.16, 0.1, 'bandpass', 1800, 950, 1.8, 0.2);
        this.triggerTone(ctx, dest, t + 0.22, 0.08, 'sine', 150, 72, 0.16);
        break;
      }

      case 'timer_warning': {
        this.trackVoice(0.16);
        // Quiet wooden rim chime (never loud or alarming)
        this.triggerTone(ctx, dest, t, 0.14, 'sine', 660, 650, 0.12);
        break;
      }

      case 'victory': {
        this.trackVoice(0.68);
        // Warm restrained major arpeggio (C5 - E5 - G5 - C6)
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          this.triggerTone(ctx, dest, t + idx * 0.085, 0.34, 'triangle', freq, freq, 0.11);
        });
        break;
      }
    }
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || !this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const gain = this.musicGain;

    gain.gain.setTargetAtTime(GAIN_DEFAULTS.music, ctx.currentTime, 0.25);

    const chords = [
      [261.63, 329.63, 392.0], // Cmaj
      [220.0, 261.63, 329.63], // Amin
      [174.61, 220.0, 261.63], // Fmaj
      [196.0, 246.94, 293.66], // Gmaj
    ];

    const playChord = () => {
      if (!this.ctx || !this.musicGain) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = this.ctx.currentTime;
      const chord = chords[this.musicStep % chords.length] ?? chords[0];
      this.musicStep += 1;
      if (!chord) return;

      for (const freq of chord) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.5, now);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.18, now + 0.6);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

        osc.connect(env);
        env.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 3.5);
        this.musicOscillators.push(osc);
        osc.onended = () => {
          this.musicOscillators = this.musicOscillators.filter((o) => o !== osc);
        };
      }
    };

    playChord();
    this.musicTimer = setInterval(playChord, 3500);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    for (const osc of this.musicOscillators) {
      try {
        osc.stop();
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    this.musicOscillators = [];
  }

  private attachLifecycleListeners(): void {
    if (this.listenersAttached) return;
    this.listenersAttached = true;

    const unlock = () => {
      this.unlockFromGesture();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopMusicLoop();
        if (this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      } else {
        if (this.ctx && this.ctx.state === 'suspended' && this.unlocked) {
          void this.ctx.resume().then(() => {
            this.syncSettings();
          });
        } else {
          this.syncSettings();
        }
      }
    });

    useSettingsStore.subscribe(() => {
      this.syncSettings();
    });
  }
}

export const audioService = new AudioService();
