import { WORLD_ORDER, type WorldId } from '../styles/theme';
import type { SavedProgress } from './types';

const STORAGE_KEY = 'utsav_path_of_light_progress_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  muted: false,
  reducedMotion: false,
  lastWorldId: 'diwali',
  completedLevelIds: [],
};

function isValidWorldId(value: unknown): value is WorldId {
  return typeof value === 'string' && WORLD_ORDER.includes(value as WorldId);
}

export function loadProgress(): SavedProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PROGRESS };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PROGRESS };
    }
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      muted: Boolean(parsed.muted),
      reducedMotion: Boolean(parsed.reducedMotion),
      lastWorldId: isValidWorldId(parsed.lastWorldId)
        ? parsed.lastWorldId
        : DEFAULT_PROGRESS.lastWorldId,
      completedLevelIds: Array.isArray(parsed.completedLevelIds)
        ? parsed.completedLevelIds.filter(
            (id): id is string => typeof id === 'string',
          )
        : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearProgress(): SavedProgress {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_PROGRESS };
}
