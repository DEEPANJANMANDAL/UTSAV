import type { WorldId } from '../styles/theme';
import {
  clampVolume,
  computeEffectiveGain,
  DEFAULT_VOLUME_SETTINGS,
  getMusicUrlForWorld,
  getSfxUrl,
  getWorldMusicArrangement,
  type AudioSfxId,
  type FestivalInstrument,
  type FestivalPercussionStyle,
  type PercussionHitKind,
  type VolumeSettings,
} from './audioConfig';

/**
 * Singleton Web Audio manager routing independent `musicGain` and `sfxGain` buses
 * into `masterGain`. Loads optional MP3 files from `public/audio/` and falls back
 * seamlessly to procedural sitar/shehnai/celesta synthesis when absent.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private settings: VolumeSettings = { ...DEFAULT_VOLUME_SETTINGS };
  private stateListenerAttached = false;

  // Cached decoded buffers (null = checked & absent/unavailable -> use synth fallback)
  private sfxBuffers = new Map<AudioSfxId, AudioBuffer | null>();
  private sfxLoading = new Map<AudioSfxId, Promise<AudioBuffer | null>>();

  private musicBuffers = new Map<WorldId, AudioBuffer | null>();
  private musicLoading = new Map<WorldId, Promise<AudioBuffer | null>>();

  // Currently playing world music state
  private currentWorldId: WorldId | null = null;
  private activeMusicSource: AudioBufferSourceNode | null = null;
  private synthMusicTimer: number | null = null;
  private synthDroneOscs: OscillatorNode[] = [];
  private synthDroneGain: GainNode | null = null;
  private synthStepIndex = 0;
  private musicSessionId = 0;
  private noiseBuffer: AudioBuffer | null = null;

  setMuted(muted: boolean): void {
    this.settings.muted = muted;
    this.applyGainValues();
    if (muted || !this.settings.musicEnabled) {
      this.stopMusic();
    } else if (this.currentWorldId) {
      this.ensureContext(true);
      this.startCurrentMusic();
    }
  }

  isMuted(): boolean {
    return this.settings.muted;
  }

  setMusicEnabled(enabled: boolean): void {
    this.settings.musicEnabled = enabled;
    this.applyGainValues();
    if (!enabled || this.settings.muted) {
      this.stopMusic();
    } else if (this.currentWorldId) {
      this.ensureContext(true);
      this.startCurrentMusic();
    }
  }

  setEffectsEnabled(enabled: boolean): void {
    this.settings.effectsEnabled = enabled;
    this.applyGainValues();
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
    if (partial.musicEnabled !== undefined) {
      this.settings.musicEnabled = partial.musicEnabled;
    }
    if (partial.effectsEnabled !== undefined) {
      this.settings.effectsEnabled = partial.effectsEnabled;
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
    if (this.settings.muted || !this.settings.musicEnabled) {
      this.stopMusic();
    } else if (this.currentWorldId) {
      this.startCurrentMusic();
    }
  }

  getVolumes(): VolumeSettings {
    return { ...this.settings };
  }

  getCurrentWorldId(): WorldId | null {
    return this.currentWorldId;
  }

  isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  unlock(): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (ctx.state === 'running') {
      if (this.currentWorldId && !this.settings.muted && this.settings.musicEnabled) {
        this.startCurrentMusic();
      }
      return;
    }
    ctx
      .resume()
      .then(() => {
        if (
          this.ctx?.state === 'running' &&
          this.currentWorldId &&
          !this.settings.muted &&
          this.settings.musicEnabled
        ) {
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
    if (this.settings.muted || !this.settings.musicEnabled) {
      return;
    }
    this.startCurrentMusic();
  }

  stopMusic(): void {
    this.musicSessionId += 1;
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
    for (const osc of this.synthDroneOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.synthDroneOscs = [];
    if (this.synthDroneGain) {
      try {
        this.synthDroneGain.disconnect();
      } catch {
        // Ignore
      }
      this.synthDroneGain = null;
    }
  }

  private ensureContext(allowCreate = false): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      if (!allowCreate) {
        return null;
      }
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
          !this.settings.muted &&
          this.settings.musicEnabled
        ) {
          this.startCurrentMusic();
        }
      });
    }

    if (this.ctx.state === 'suspended' && allowCreate) {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions before qualifying user gesture
      });
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.3));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private applyGainValues(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : clampVolume(this.settings.masterVolume);
    const music = this.settings.musicEnabled
      ? clampVolume(this.settings.musicVolume)
      : 0;
    const sfx = this.settings.effectsEnabled
      ? clampVolume(this.settings.sfxVolume)
      : 0;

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
    if (!worldId || !this.settings.musicEnabled || this.settings.muted) return;
    if (this.activeMusicSource || this.synthMusicTimer !== null) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    const sessionId = this.musicSessionId;

    // Preload optional file even if AudioContext is still suspended
    const cached = this.musicBuffers.get(worldId);
    if (cached === undefined && !this.musicLoading.has(worldId)) {
      const promise = this.loadAudioBuffer(getMusicUrlForWorld(worldId)).then((buf) => {
        this.musicBuffers.set(worldId, buf);
        this.musicLoading.delete(worldId);
        if (
          buf &&
          this.musicSessionId === sessionId &&
          this.currentWorldId === worldId &&
          !this.settings.muted &&
          this.settings.musicEnabled &&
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

    this.startSynthMusic(worldId, sessionId);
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

  private triggerMelodyVoice(
    ctx: AudioContext,
    dest: AudioNode,
    instrument: FestivalInstrument,
    freqHz: number,
    durationSeconds: number,
  ): void {
    const now = ctx.currentTime;
    const dur = Math.max(0.2, durationSeconds);

    if (instrument === 'sitar') {
      // Plucked string with shimmering upper overtone & resonant lowpass sweep
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4800, freqHz * 7.5), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(400, freqHz * 2.1), now + dur * 0.85);
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.072, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.15);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      // Subtle sitar meend bend into the pitch
      osc1.frequency.setValueAtTime(freqHz * 0.96, now);
      osc1.frequency.exponentialRampToValueAtTime(freqHz, now + 0.055);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freqHz * 2.003, now);
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur * 1.2);
      osc2.stop(now + dur * 1.2);
      return;
    }

    if (instrument === 'shehnai') {
      // Warm festive reed timbre with expressive gentle vibrato
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(Math.min(2600, freqHz * 2.4), now);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.088, now + 0.055);
      gain.gain.setTargetAtTime(0.055, now + 0.09, dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.02);

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(freqHz * 0.996, now);
      oscB.frequency.setValueAtTime(freqHz * 1.004, now);

      const vibrato = ctx.createOscillator();
      const vibratoGain = ctx.createGain();
      vibrato.frequency.value = 5.4;
      vibratoGain.gain.value = freqHz * 0.009;
      vibrato.connect(vibratoGain);
      vibratoGain.connect(oscA.frequency);
      vibratoGain.connect(oscB.frequency);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      vibrato.start(now);
      oscA.start(now);
      oscB.start(now);
      vibrato.stop(now + dur * 1.08);
      oscA.stop(now + dur * 1.08);
      oscB.stop(now + dur * 1.08);
      return;
    }

    // Celesta / Winter Music-Box Bell: crystalline fundamental + octave/third shimmer
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.35);

    const bell = ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(freqHz, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freqHz * 2, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.24, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.01, now + Math.min(0.22, dur));

    const chimePing = ctx.createOscillator();
    chimePing.type = 'triangle';
    chimePing.frequency.setValueAtTime(freqHz * 4, now);
    const pingGain = ctx.createGain();
    pingGain.gain.setValueAtTime(0.08, now);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    bell.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    chimePing.connect(pingGain);
    pingGain.connect(gain);
    gain.connect(dest);

    bell.start(now);
    overtone.start(now);
    chimePing.start(now);
    bell.stop(now + dur * 1.4);
    overtone.stop(now + dur * 1.4);
    chimePing.stop(now + 0.11);
  }

  private triggerBassNote(
    ctx: AudioContext,
    dest: AudioNode,
    freqHz: number,
    durationSeconds: number,
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.45, durationSeconds));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + Math.max(0.5, durationSeconds + 0.06));
  }

  private triggerPercussion(
    ctx: AudioContext,
    dest: AudioNode,
    style: FestivalPercussionStyle,
    hit: PercussionHitKind,
  ): void {
    const now = ctx.currentTime;

    if (style === 'tabla') {
      if (hit === 'bass') {
        // Warm resonant bayaa (ge) pitch sweep
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(76, now + 0.15);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.065, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.24);
      } else {
        // Crisp dayan (na/tin) rim tap
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(392, now);
        osc.frequency.exponentialRampToValueAtTime(295, now + 0.07);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.036, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.12);
      }
      return;
    }

    if (style === 'dhak') {
      if (hit === 'bass') {
        // Deep resonant Durga Puja dhak barrel beat
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(132, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.18);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (hit === 'accent') {
        // Shimmering bronze kansi bell partial
        const p1 = ctx.createOscillator();
        const p2 = ctx.createOscillator();
        const g = ctx.createGain();
        p1.type = 'sine';
        p2.type = 'sine';
        p1.frequency.setValueAtTime(1240, now);
        p2.frequency.setValueAtTime(1890, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.022, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
        p1.connect(g);
        p2.connect(g);
        g.connect(dest);
        p1.start(now);
        p2.start(now);
        p1.stop(now + 0.18);
        p2.stop(now + 0.18);
      } else {
        // Crisp dhak stick slap (taak)
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        filter.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.036, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
        src.connect(filter);
        filter.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.09);
      }
      return;
    }

    // Sleigh bells: bright crisp silver jingle shimmer
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = hit === 'accent' ? 6200 : 5100;
    hp.Q.value = 2.6;
    const g = ctx.createGain();
    const peak = hit === 'bass' ? 0.034 : hit === 'accent' ? 0.024 : 0.028;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0006, now + 0.13);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(now);
    src.stop(now + 0.14);
  }

  private startSynthMusic(worldId: WorldId, sessionId: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || typeof window === 'undefined') return;

    const arrangement = getWorldMusicArrangement(worldId);
    this.synthStepIndex = 0;

    // Warm harmonic festival drone (tanpura / pad)
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    droneGain.gain.linearRampToValueAtTime(0.034, ctx.currentTime + 0.9);
    droneGain.connect(this.musicGain);
    this.synthDroneGain = droneGain;

    this.synthDroneOscs = arrangement.droneHzList.map((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz, ctx.currentTime);
      if (idx > 0) {
        const subGain = ctx.createGain();
        subGain.gain.value = 0.52;
        osc.connect(subGain);
        subGain.connect(droneGain);
      } else {
        osc.connect(droneGain);
      }
      osc.start();
      return osc;
    });

    const playStep = () => {
      if (
        this.musicSessionId !== sessionId ||
        !this.ctx ||
        !this.musicGain ||
        this.settings.muted ||
        !this.settings.musicEnabled
      ) {
        return;
      }

      const step = arrangement.steps[this.synthStepIndex % arrangement.steps.length];
      if (step.freqHz > 0) {
        this.triggerMelodyVoice(
          this.ctx,
          this.musicGain,
          arrangement.instrument,
          step.freqHz,
          arrangement.stepSeconds * Math.max(1, step.durationSteps),
        );
      }
      if (step.bassHz) {
        this.triggerBassNote(
          this.ctx,
          this.musicGain,
          step.bassHz,
          arrangement.stepSeconds * 3.2,
        );
      }
      if (step.perc) {
        this.triggerPercussion(
          this.ctx,
          this.musicGain,
          arrangement.percussion,
          step.perc,
        );
      }

      this.synthStepIndex += 1;
    };

    playStep();
    this.synthMusicTimer = window.setInterval(
      playStep,
      Math.max(180, Math.round(arrangement.stepSeconds * 1000)),
    );
  }

  private playBufferIfReady(id: AudioSfxId, volume = 1): boolean {
    if (
      computeEffectiveGain(
        this.settings.muted,
        this.settings.masterVolume,
        this.settings.sfxVolume,
        this.settings.effectsEnabled,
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

  playWorldChime(worldId?: WorldId): void {
    const targetWorld = worldId ?? this.currentWorldId ?? 'diwali';
    if (this.playBufferIfReady('beam', 0.75)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const arrangement = getWorldMusicArrangement(targetWorld);
    const now = ctx.currentTime;
    arrangement.chimeNotesHz.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type =
        targetWorld === 'durga-puja'
          ? 'sawtooth'
          : targetWorld === 'diwali'
            ? 'triangle'
            : 'sine';
      const start = now + idx * (targetWorld === 'christmas' ? 0.055 : 0.045);
      osc.frequency.setValueAtTime(freq, start);

      if (targetWorld === 'durga-puja') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.45);
    });

    if (targetWorld === 'durga-puja') {
      this.triggerPercussion(ctx, this.sfxGain, 'dhak', 'bass');
    } else if (targetWorld === 'christmas') {
      this.triggerPercussion(ctx, this.sfxGain, 'sleighbell', 'accent');
    }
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
