import type { WorldId } from '../styles/theme';

export type AudioSfxId =
  | 'tap'
  | 'beam'
  | 'target'
  | 'victory'
  | 'mirror'
  | 'dhak'
  | 'finale';

export interface VolumeSettings {
  muted: boolean;
  musicEnabled: boolean;
  effectsEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
}

export const DEFAULT_VOLUME_SETTINGS: VolumeSettings = {
  muted: false,
  musicEnabled: true,
  effectsEnabled: true,
  masterVolume: 0.85,
  musicVolume: 0.55,
  sfxVolume: 0.8,
};

export const WORLD_MUSIC_FILES: Record<WorldId, string> = {
  diwali: '/audio/music-diwali.mp3',
  'durga-puja': '/audio/music-durga-puja.mp3',
  christmas: '/audio/music-christmas.mp3',
};

export const SFX_FILES: Record<AudioSfxId, string> = {
  tap: '/audio/sfx-tap.mp3',
  beam: '/audio/sfx-beam.mp3',
  target: '/audio/sfx-target.mp3',
  victory: '/audio/sfx-victory.mp3',
  mirror: '/audio/sfx-mirror.mp3',
  dhak: '/audio/sfx-dhak.mp3',
  finale: '/audio/sfx-finale.mp3',
};

export interface WorldSynthPalette {
  droneHz: number;
  notesHz: readonly number[];
  stepSeconds: number;
  waveform: OscillatorType;
  accentPulse: boolean;
}

export type FestivalInstrument = 'sitar' | 'shehnai' | 'celesta';
export type FestivalPercussionStyle = 'tabla' | 'dhak' | 'sleighbell';
export type PercussionHitKind = 'bass' | 'treble' | 'accent';

export interface MusicStepNote {
  /** 0 or undefined = sustain / rest */
  freqHz: number;
  /** Note length in step units */
  durationSteps: number;
  /** Optional harmony / chord root Hz */
  bassHz?: number;
  /** Optional percussion strike on this step */
  perc?: PercussionHitKind;
}

export interface FestivalMusicArrangement {
  worldId: WorldId;
  themeTitle: string;
  instrument: FestivalInstrument;
  percussion: FestivalPercussionStyle;
  stepSeconds: number;
  droneHzList: readonly number[];
  chimeNotesHz: readonly number[];
  steps: readonly MusicStepNote[];
}

export const WORLD_SYNTH_MUSIC: Record<WorldId, WorldSynthPalette> = {
  diwali: {
    // Raga Bhupali / Yaman festive evening palette
    droneHz: 130.81, // C3
    notesHz: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    stepSeconds: 0.32,
    waveform: 'triangle',
    accentPulse: false,
  },
  'durga-puja': {
    // Agamani / Khamaj festive shehnai + dhak palette
    droneHz: 146.83, // D3
    notesHz: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 587.33],
    stepSeconds: 0.27,
    waveform: 'sawtooth',
    accentPulse: true,
  },
  christmas: {
    // G major winter carol celesta + sleigh bell palette
    droneHz: 196.0, // G3
    notesHz: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
    stepSeconds: 0.26,
    waveform: 'sine',
    accentPulse: false,
  },
};

export const WORLD_MUSIC_ARRANGEMENTS: Record<WorldId, FestivalMusicArrangement> = {
  diwali: {
    worldId: 'diwali',
    themeTitle: 'Sitar & Tabla · Evening Bhupali',
    instrument: 'sitar',
    percussion: 'tabla',
    stepSeconds: 0.32,
    droneHzList: [130.81, 196.0], // C3 + G3 tanpura fifth
    chimeNotesHz: [261.63, 329.63, 392.0, 523.25, 659.25],
    steps: [
      // Bar 1: Sitar motif in Raga Bhupali (C D E G A C') + Teentaal tabla
      { freqHz: 392.0, durationSteps: 1, bassHz: 130.81, perc: 'bass' },
      { freqHz: 440.0, durationSteps: 1 },
      { freqHz: 523.25, durationSteps: 2, perc: 'treble' },
      { freqHz: 0, durationSteps: 1 },
      { freqHz: 587.33, durationSteps: 1, perc: 'bass' },
      { freqHz: 659.25, durationSteps: 1 },
      { freqHz: 587.33, durationSteps: 1, perc: 'treble' },
      // Bar 2: Graceful descent
      { freqHz: 523.25, durationSteps: 1, perc: 'treble' },
      { freqHz: 440.0, durationSteps: 1 },
      { freqHz: 392.0, durationSteps: 1, perc: 'treble' },
      { freqHz: 329.63, durationSteps: 2 },
      { freqHz: 392.0, durationSteps: 1, perc: 'bass' },
      { freqHz: 440.0, durationSteps: 1 },
      { freqHz: 392.0, durationSteps: 2, perc: 'treble' },
      // Bar 3: Yaman F#4 evening glow
      { freqHz: 329.63, durationSteps: 1, bassHz: 130.81, perc: 'bass' },
      { freqHz: 369.99, durationSteps: 1 },
      { freqHz: 392.0, durationSteps: 1, perc: 'treble' },
      { freqHz: 440.0, durationSteps: 1 },
      { freqHz: 523.25, durationSteps: 2, perc: 'bass' },
      { freqHz: 440.0, durationSteps: 1 },
      { freqHz: 392.0, durationSteps: 1, perc: 'treble' },
      // Bar 4: Peaceful courtyard resolve
      { freqHz: 329.63, durationSteps: 1, perc: 'treble' },
      { freqHz: 293.66, durationSteps: 1 },
      { freqHz: 261.63, durationSteps: 2, perc: 'bass' },
      { freqHz: 293.66, durationSteps: 1 },
      { freqHz: 329.63, durationSteps: 1, perc: 'treble' },
      { freqHz: 392.0, durationSteps: 2 },
    ],
  },
  'durga-puja': {
    worldId: 'durga-puja',
    themeTitle: 'Dhak, Kansi & Agamani Shehnai',
    instrument: 'shehnai',
    percussion: 'dhak',
    stepSeconds: 0.27,
    droneHzList: [146.83, 220.0], // D3 + A3 drone
    chimeNotesHz: [293.66, 369.99, 440.0, 587.33],
    steps: [
      // Bar 1: Agamani Shehnai call with lively Dhak & Kansi beat
      { freqHz: 293.66, durationSteps: 2, bassHz: 146.83, perc: 'bass' },
      { freqHz: 0, durationSteps: 1, perc: 'accent' },
      { freqHz: 369.99, durationSteps: 1, perc: 'treble' },
      { freqHz: 392.0, durationSteps: 1, perc: 'bass' },
      { freqHz: 440.0, durationSteps: 2, perc: 'treble' },
      { freqHz: 0, durationSteps: 1, perc: 'accent' },
      // Bar 2: Celebratory cadence
      { freqHz: 493.88, durationSteps: 1, perc: 'bass' },
      { freqHz: 440.0, durationSteps: 1, perc: 'accent' },
      { freqHz: 392.0, durationSteps: 1, perc: 'treble' },
      { freqHz: 369.99, durationSteps: 1, perc: 'bass' },
      { freqHz: 329.63, durationSteps: 2, perc: 'treble' },
      { freqHz: 293.66, durationSteps: 1, perc: 'accent' },
      { freqHz: 329.63, durationSteps: 1, perc: 'treble' },
      // Bar 3: High sandhya uplift
      { freqHz: 440.0, durationSteps: 2, bassHz: 146.83, perc: 'bass' },
      { freqHz: 523.25, durationSteps: 1, perc: 'accent' },
      { freqHz: 493.88, durationSteps: 1, perc: 'treble' },
      { freqHz: 440.0, durationSteps: 1, perc: 'bass' },
      { freqHz: 392.0, durationSteps: 1, perc: 'accent' },
      { freqHz: 440.0, durationSteps: 2, perc: 'treble' },
      // Bar 4: Joyful dhak roll & return
      { freqHz: 369.99, durationSteps: 1, perc: 'bass' },
      { freqHz: 392.0, durationSteps: 1, perc: 'accent' },
      { freqHz: 440.0, durationSteps: 1, perc: 'treble' },
      { freqHz: 369.99, durationSteps: 1, perc: 'bass' },
      { freqHz: 329.63, durationSteps: 2, perc: 'treble' },
      { freqHz: 293.66, durationSteps: 2, perc: 'accent' },
    ],
  },
  christmas: {
    worldId: 'christmas',
    themeTitle: 'Winter Carol Celesta & Sleigh Bells',
    instrument: 'celesta',
    percussion: 'sleighbell',
    stepSeconds: 0.25,
    droneHzList: [196.0, 293.66], // G3 + D4 warm winter fifth
    chimeNotesHz: [392.0, 493.88, 587.33, 783.99, 987.77],
    steps: [
      // Bar 1: "Jingle bells, jingle bells" (G major)
      { freqHz: 493.88, durationSteps: 1, bassHz: 196.0, perc: 'bass' },
      { freqHz: 493.88, durationSteps: 1, perc: 'accent' },
      { freqHz: 493.88, durationSteps: 2, perc: 'treble' },
      { freqHz: 0, durationSteps: 1 },
      { freqHz: 493.88, durationSteps: 1, perc: 'bass' },
      { freqHz: 493.88, durationSteps: 1, perc: 'accent' },
      { freqHz: 493.88, durationSteps: 2, perc: 'treble' },
      { freqHz: 0, durationSteps: 1 },
      // Bar 2: "Jingle all the way"
      { freqHz: 493.88, durationSteps: 1, bassHz: 196.0, perc: 'bass' },
      { freqHz: 587.33, durationSteps: 1, perc: 'accent' },
      { freqHz: 392.0, durationSteps: 1.5, perc: 'treble' },
      { freqHz: 440.0, durationSteps: 1, perc: 'accent' },
      { freqHz: 493.88, durationSteps: 3.5, bassHz: 196.0, perc: 'bass' },
      { freqHz: 0, durationSteps: 1 },
      // Bar 3: "Oh what fun it is to ride" (IV - C chord shift)
      { freqHz: 523.25, durationSteps: 1, bassHz: 261.63, perc: 'bass' },
      { freqHz: 523.25, durationSteps: 1, perc: 'accent' },
      { freqHz: 523.25, durationSteps: 1.5, perc: 'treble' },
      { freqHz: 523.25, durationSteps: 1, perc: 'accent' },
      { freqHz: 523.25, durationSteps: 1, bassHz: 196.0, perc: 'bass' },
      { freqHz: 493.88, durationSteps: 1, perc: 'accent' },
      { freqHz: 493.88, durationSteps: 1, perc: 'treble' },
      { freqHz: 493.88, durationSteps: 1, perc: 'accent' },
      // Bar 4: "One-horse open sleigh" (V - D chord -> G)
      { freqHz: 587.33, durationSteps: 1, bassHz: 293.66, perc: 'bass' },
      { freqHz: 587.33, durationSteps: 1, perc: 'accent' },
      { freqHz: 523.25, durationSteps: 1, perc: 'treble' },
      { freqHz: 440.0, durationSteps: 1, perc: 'accent' },
      { freqHz: 392.0, durationSteps: 3.5, bassHz: 196.0, perc: 'bass' },
      { freqHz: 0, durationSteps: 1 },
    ],
  },
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function computeEffectiveGain(
  muted: boolean,
  masterVolume: number,
  channelVolume: number,
  channelEnabled = true,
): number {
  if (muted || !channelEnabled) return 0;
  return clampVolume(masterVolume) * clampVolume(channelVolume);
}

export function getMusicUrlForWorld(worldId: WorldId): string {
  return WORLD_MUSIC_FILES[worldId] ?? WORLD_MUSIC_FILES.diwali;
}

export function getSfxUrl(id: AudioSfxId): string {
  return SFX_FILES[id];
}

export function getWorldSynthScale(worldId: WorldId): WorldSynthPalette {
  return WORLD_SYNTH_MUSIC[worldId] ?? WORLD_SYNTH_MUSIC.diwali;
}

export function getWorldMusicArrangement(
  worldId: WorldId,
): FestivalMusicArrangement {
  return WORLD_MUSIC_ARRANGEMENTS[worldId] ?? WORLD_MUSIC_ARRANGEMENTS.diwali;
}
