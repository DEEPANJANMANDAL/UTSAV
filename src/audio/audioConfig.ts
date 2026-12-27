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
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
}

export const DEFAULT_VOLUME_SETTINGS: VolumeSettings = {
  muted: false,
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

export const WORLD_SYNTH_MUSIC: Record<WorldId, WorldSynthPalette> = {
  diwali: {
    // Bhupali pentatonic (warm evening tanpura drone + soft plucked notes)
    droneHz: 130.81, // C3
    notesHz: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    stepSeconds: 1.15,
    waveform: 'sine',
    accentPulse: false,
  },
  'durga-puja': {
    // Sharad Yaman-inspired pentatonic with gentle rhythmic dhak undertone
    droneHz: 146.83, // D3
    notesHz: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
    stepSeconds: 0.92,
    waveform: 'triangle',
    accentPulse: true,
  },
  christmas: {
    // Winter carol celesta-inspired music-box notes
    droneHz: 196.0, // G3
    notesHz: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
    stepSeconds: 1.05,
    waveform: 'sine',
    accentPulse: false,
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
): number {
  if (muted) return 0;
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
