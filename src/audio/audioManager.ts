import type { WorldId } from '../styles/theme';
import {
  clampVolume,
  computeEffectiveGain,
  DEFAULT_VOLUME_SETTINGS,
  getMusicUrlForWorld,
  getSfxUrl,
  getWorldSynthScale,
  type AudioSfxId,
  type VolumeSettings,
} from './audioConfig';

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private settings: VolumeSettings = { ...DEFAULT_VOLUME_SETTINGS };
  private stateListenerAttached = false;
  private autoResumeAttempted = false;

  // Cached decoded buffers (null = checked & absent/unavailable -> use synth fallback)
  private sfxBuffers = new Map<AudioSfxId, AudioBuffer | null>();
  private sfxLoading = new Map<AudioSfxId, Promise<AudioBuffer | null>>();

  private musicBuffers = new Map<WorldId, AudioBuffer | null>();
  private musicLoading = new Map<WorldId, Promise<AudioBuffer | null>>();

  // Currently playing world music state
  private currentWorldId: WorldId | null = null;
  private activeMusicSource: AudioBufferSourceNode | null = null;
  private synthMusicTimer: number | null = null;
  private synthDroneOsc: OscillatorNode | null = null;
  private synthDroneGain: GainNode | null = null;
  private synthStepIndex = 0;

  setMuted(muted: boolean): void {
    this.settings.muted = muted;
    this.applyGainValues();
    if (!muted && this.currentWorldId) {
      this.ensureContext(true);
      this.startCurrentMusic();
    }
  }

  isMuted(): boolean {
    return this.settings.muted;
  }

  setMasterVolume(volume: number): void {
    this.settings.masterVolume = clampVolume(volume);
    this.applyGainValues();
  }

  setMusicVolume(volume: number): void {
    this.settings.musicVolume = clampVolume(volume);
    this.applyGainValues();
  }

  setSfxVolume(volume: number): void {
    this.settings.sfxVolume = clampVolume(volume);
    this.applyGainValues();
  }

  setVolumes(partial: Partial<VolumeSettings>): void {
    if (partial.muted !== undefined) {
      this.settings.muted = partial.muted;
    }
    if (partial.masterVolume !== undefined) {
      this.settings.masterVolume = clampVolume(partial.masterVolume);
    }
    if (partial.musicVolume !== undefined) {
      this.settings.musicVolume = clampVolume(partial.musicVolume);
    }
    if (partial.sfxVolume !== undefined) {
      this.settings.sfxVolume = clampVolume(partial.sfxVolume);
    }
    this.applyGainValues();
    if (!this.settings.muted && this.currentWorldId) {
      this.startCurrentMusic();
    }
  }

  getVolumes(): VolumeSettings {
    return { ...this.settings };
  }

  isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  unlock(): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (ctx.state === 'running') {
      if (this.currentWorldId && !this.settings.muted) {
        this.startCurrentMusic();
      }
      return;
    }
    ctx
      .resume()
      .then(() => {
        if (this.ctx?.state === 'running' && this.currentWorldId && !this.settings.muted) {
          this.startCurrentMusic();
        }
      })
      .catch(() => {
        // Autoplay still blocked until a qualifying gesture
      });
  }

  setWorldMusic(worldId: WorldId): void {
    const worldChanged = this.currentWorldId !== worldId;
    this.currentWorldId = worldId;
    if (worldChanged) {
      this.stopMusic();
    }
    if (this.settings.muted) {
      return;
    }
    this.startCurrentMusic();
  }

  stopMusic(): void {
    if (this.activeMusicSource) {
      try {
        this.activeMusicSource.stop();
        this.activeMusicSource.disconnect();
      } catch {
        // Already stopped
      }
      this.activeMusicSource = null;
    }
    if (this.synthMusicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.synthMusicTimer);
      this.synthMusicTimer = null;
    }
    if (this.synthDroneOsc) {
      try {
        this.synthDroneOsc.stop();
        this.synthDroneOsc.disconnect();
      } catch {
        // Already stopped
      }
      this.synthDroneOsc = null;
    }
    if (this.synthDroneGain) {
      try {
        this.synthDroneGain.disconnect();
      } catch {
        // Ignore
      }
      this.synthDroneGain = null;
    }
  }

  private ensureContext(allowResume = false): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyGainValues();
    }

    if (!this.stateListenerAttached && this.ctx) {
      this.stateListenerAttached = true;
      this.ctx.addEventListener('statechange', () => {
        if (
          this.ctx?.state === 'running' &&
          this.currentWorldId &&
          !this.settings.muted
        ) {
          this.startCurrentMusic();
        }
      });
    }

    if (this.ctx.state === 'suspended' && (allowResume || !this.autoResumeAttempted)) {
      this.autoResumeAttempted = true;
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions before qualifying user gesture
      });
    }
    return this.ctx;
  }

  private applyGainValues(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : clampVolume(this.settings.masterVolume);
    const music = clampVolume(this.settings.musicVolume);
    const sfx = clampVolume(this.settings.sfxVolume);

    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(music, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.02);
  }

  private async loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    const ctx = this.ensureContext();
    if (!ctx || typeof fetch === 'undefined') {
      return null;
    }
    try {
      const res = await fetch(url, { method: 'GET' });
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type')?.toLowerCase() ?? '';
      // Guard against SPA index.html 200 fallbacks when optional MP3s aren't present
      if (contentType.includes('text/html') || contentType.includes('application/json')) {
        return null;
      }
      const bytes = await res.arrayBuffer();
      if (bytes.byteLength < 64) return null;
      return await ctx.decodeAudioData(bytes.slice(0));
    } catch {
      return null;
    }
  }

  private getOrLoadSfxBuffer(id: AudioSfxId): AudioBuffer | null {
    if (this.sfxBuffers.has(id)) {
      return this.sfxBuffers.get(id) ?? null;
    }
    if (!this.sfxLoading.has(id)) {
      const promise = this.loadAudioBuffer(getSfxUrl(id)).then((buf) => {
        this.sfxBuffers.set(id, buf);
        this.sfxLoading.delete(id);
        return buf;
      });
      this.sfxLoading.set(id, promise);
    }
    return null;
  }

  private startCurrentMusic(): void {
    const worldId = this.currentWorldId;
    if (!worldId) return;
    if (this.activeMusicSource || this.synthMusicTimer !== null) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    // Preload optional file even if AudioContext is still suspended
    const cached = this.musicBuffers.get(worldId);
    if (cached === undefined && !this.musicLoading.has(worldId)) {
      const promise = this.loadAudioBuffer(getMusicUrlForWorld(worldId)).then((buf) => {
        this.musicBuffers.set(worldId, buf);
        this.musicLoading.delete(worldId);
        if (
          buf &&
          this.currentWorldId === worldId &&
          !this.settings.muted &&
          this.ctx?.state === 'running'
        ) {
          this.stopMusic();
          this.playMusicBuffer(buf);
        }
        return buf;
      });
      this.musicLoading.set(worldId, promise);
    }

    // Do not start oscillators/timers until AudioContext is actively running
    if (ctx.state !== 'running') {
      return;
    }

    if (cached) {
      this.playMusicBuffer(cached);
      return;
    }

    // Start synth immediately for zero wait; swaps to MP3 if one finishes loading
    this.startSynthMusic(worldId);
  }

  private playMusicBuffer(buffer: AudioBuffer): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.musicGain);
    source.start();
    this.activeMusicSource = source;
  }

  private startSynthMusic(worldId: WorldId): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || typeof window === 'undefined') return;

    const palette = getWorldSynthScale(worldId);
    this.synthStepIndex = 0;

    // Gentle ambient harmonic drone
    const drone = ctx.createOscillator();
    const droneGain = ctx.createGain();
    drone.type = 'sine';
    drone.frequency.setValueAtTime(palette.droneHz, ctx.currentTime);
    droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    droneGain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 1.2);
    drone.connect(droneGain);
    droneGain.connect(this.musicGain);
    drone.start();
    this.synthDroneOsc = drone;
    this.synthDroneGain = droneGain;

    // Repeating world-flavored melodic arpeggio
    const pattern = [0, 2, 3, 4, 2, 5, 3, 1];
    const playStep = () => {
      if (!this.ctx || !this.musicGain || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const noteIdx = pattern[this.synthStepIndex % pattern.length];
      const freq = palette.notesHz[noteIdx % palette.notesHz.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = palette.waveform;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.068, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + palette.stepSeconds * 1.35);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + palette.stepSeconds * 1.45);

      // Soft low rhythmic pulse on every 4th beat for Durga Puja
      if (palette.accentPulse && this.synthStepIndex % 4 === 0) {
        const beat = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        beat.type = 'sine';
        beat.frequency.setValueAtTime(118, now);
        beat.frequency.exponentialRampToValueAtTime(58, now + 0.16);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.06, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        beat.connect(bGain);
        bGain.connect(this.musicGain);
        beat.start(now);
        beat.stop(now + 0.24);
      }

      this.synthStepIndex += 1;
    };

    playStep();
    this.synthMusicTimer = window.setInterval(
      playStep,
      Math.max(450, Math.round(palette.stepSeconds * 1000)),
    );
  }

  private playBufferIfReady(id: AudioSfxId, volume = 1): boolean {
    if (
      computeEffectiveGain(
        this.settings.muted,
        this.settings.masterVolume,
        this.settings.sfxVolume,
      ) <= 0
    ) {
      return true;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return true;
    const buffer = this.getOrLoadSfxBuffer(id);
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, ctx.currentTime);
    src.buffer = buffer;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
    return true;
  }

  playTap(): void {
    if (this.playBufferIfReady('tap', 0.9)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playBeam(): void {
    if (this.playBufferIfReady('beam', 0.85)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playTarget(): void {
    if (this.playBufferIfReady('target', 0.95)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const notes = [659.25, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }

  playVictory(): void {
    if (this.playBufferIfReady('victory', 1)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.78);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.8);
    });
  }

  playMirrorTurn(): void {
    if (this.playBufferIfReady('mirror', 0.9)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 620 * (0.94 + Math.random() * 0.12);
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.09);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playWorldChime(): void {
    if (this.playBufferIfReady('beam', 0.75)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  playLevelLit(): void {
    this.playVictory();
  }

  playDhakBeat(): void {
    if (this.playBufferIfReady('dhak', 0.95)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.19);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playTreeStarFinale(): void {
    if (this.playBufferIfReady('finale', 1)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.95);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }
}

export const audioManager = new AudioManager();
