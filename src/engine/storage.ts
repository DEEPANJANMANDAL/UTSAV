/**
 * Client-side persistence using `localStorage` with defensive sanitization.
 * Guards against corrupt JSON, invalid world/date keys, and out-of-range numbers.
 */
import { clampVolume, DEFAULT_VOLUME_SETTINGS } from '../audio/audioConfig';
import { WORLD_ORDER, type WorldId } from '../styles/theme';
import {
  DEFAULT_TOOL_INVENTORY,
  getEquippedSkin,
  getToolInventory,
  getUnlockedSkins,
} from './collectibles';
import { isValidDateKey } from './dailyPuzzle';
import { sanitizeSavedPostcards } from './vault';
import type { DailyBestRecord, SavedProgress } from './types';

export const PROGRESS_STORAGE_KEY = 'utsav_path_of_light_progress_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  muted: DEFAULT_VOLUME_SETTINGS.muted,
  musicEnabled: true,
  effectsEnabled: true,
  vibrationEnabled: true,
  colorBlindSymbols: false,
  masterVolume: DEFAULT_VOLUME_SETTINGS.masterVolume,
  musicVolume: DEFAULT_VOLUME_SETTINGS.musicVolume,
  sfxVolume: DEFAULT_VOLUME_SETTINGS.sfxVolume,
  reducedMotion: false,
  tutorialSeen: false,
  lastWorldId: 'diwali',
  completedLevelIds: [],
  unlockedLevelIds: [],
  bestStarsByLevel: {},
  bestMovesByLevel: {},
  bestTimeSecondsByLevel: {},
  dailyCompletedDates: [],
  dailyBestByDate: {},
  spentStars: 0,
  unlockedLanternSkins: ['classic-brass'],
  equippedLanternSkin: 'classic-brass',
  toolInventory: { ...DEFAULT_TOOL_INVENTORY },
  savedPostcards: [],
};

function isValidWorldId(value: unknown): value is WorldId {
  return typeof value === 'string' && WORLD_ORDER.includes(value as WorldId);
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(
    new Set(value.filter((id): id is string => typeof id === 'string')),
  );
}

function sanitizeNumberRecord(value: unknown, allowZero = false): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (
      typeof val === 'number' &&
      Number.isFinite(val) &&
      (allowZero ? val >= 0 : val > 0)
    ) {
      result[key] = val;
    }
  }
  return result;
}

function sanitizeDailyCompletedDates(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(new Set(value.filter(isValidDateKey))).sort();
}

function sanitizeDailyBestByDate(
  value: unknown,
): Record<string, DailyBestRecord> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const result: Record<string, DailyBestRecord> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!isValidDateKey(key) || !raw || typeof raw !== 'object') {
      continue;
    }
    const rec = raw as Partial<DailyBestRecord>;
    if (
      typeof rec.stars === 'number' &&
      Number.isFinite(rec.stars) &&
      rec.stars >= 1 &&
      typeof rec.moves === 'number' &&
      Number.isFinite(rec.moves) &&
      rec.moves >= 1 &&
      typeof rec.elapsedSeconds === 'number' &&
      Number.isFinite(rec.elapsedSeconds) &&
      rec.elapsedSeconds >= 0
    ) {
      result[key] = {
        stars: Math.max(1, Math.min(3, Math.round(rec.stars))),
        moves: Math.max(1, Math.round(rec.moves)),
        elapsedSeconds: Math.round(rec.elapsedSeconds),
      };
    }
  }
  return result;
}

export function createEmptyProgress(): SavedProgress {
  return {
    muted: DEFAULT_PROGRESS.muted,
    musicEnabled: DEFAULT_PROGRESS.musicEnabled,
    effectsEnabled: DEFAULT_PROGRESS.effectsEnabled,
    vibrationEnabled: DEFAULT_PROGRESS.vibrationEnabled,
    colorBlindSymbols: DEFAULT_PROGRESS.colorBlindSymbols,
    masterVolume: DEFAULT_PROGRESS.masterVolume,
    musicVolume: DEFAULT_PROGRESS.musicVolume,
    sfxVolume: DEFAULT_PROGRESS.sfxVolume,
    reducedMotion: DEFAULT_PROGRESS.reducedMotion,
    tutorialSeen: DEFAULT_PROGRESS.tutorialSeen,
    lastWorldId: DEFAULT_PROGRESS.lastWorldId,
    completedLevelIds: [],
    unlockedLevelIds: [],
    bestStarsByLevel: {},
    bestMovesByLevel: {},
    bestTimeSecondsByLevel: {},
    dailyCompletedDates: [],
    dailyBestByDate: {},
    spentStars: 0,
    unlockedLanternSkins: ['classic-brass'],
    equippedLanternSkin: 'classic-brass',
    toolInventory: { ...DEFAULT_TOOL_INVENTORY },
    savedPostcards: [],
  };
}

export function recordLevelCompletion(
  prev: SavedProgress,
  levelId: string,
  stars: number,
  moves: number,
  nextLevelId?: string,
  solveTimeSeconds?: number,
): SavedProgress {
  const safeStars = Math.max(1, Math.min(3, Math.round(stars)));
  const safeMoves = Math.max(1, Math.round(moves));
  const hasValidTime =
    typeof solveTimeSeconds === 'number' &&
    Number.isFinite(solveTimeSeconds) &&
    solveTimeSeconds >= 0;
  const safeTime = hasValidTime ? Math.round(solveTimeSeconds) : undefined;

  const completedLevelIds = prev.completedLevelIds.includes(levelId)
    ? prev.completedLevelIds
    : [...prev.completedLevelIds, levelId];

  const unlockedSet = new Set(prev.unlockedLevelIds);
  unlockedSet.add(levelId);
  if (nextLevelId) {
    unlockedSet.add(nextLevelId);
  }

  const prevStars = prev.bestStarsByLevel[levelId] ?? 0;
  const prevBestMoves = prev.bestMovesByLevel[levelId];
  const prevTimes = prev.bestTimeSecondsByLevel ?? {};
  const prevBestTime = prevTimes[levelId];

  return {
    ...prev,
    completedLevelIds,
    unlockedLevelIds: Array.from(unlockedSet),
    bestStarsByLevel: {
      ...prev.bestStarsByLevel,
      [levelId]: Math.max(prevStars, safeStars),
    },
    bestMovesByLevel: {
      ...prev.bestMovesByLevel,
      [levelId]:
        prevBestMoves !== undefined
          ? Math.min(prevBestMoves, safeMoves)
          : safeMoves,
    },
    bestTimeSecondsByLevel:
      safeTime !== undefined
        ? {
            ...prevTimes,
            [levelId]:
              prevBestTime !== undefined
                ? Math.min(prevBestTime, safeTime)
                : safeTime,
          }
        : { ...prevTimes },
  };
}

export function recordDailyCompletion(
  prev: SavedProgress,
  dateKey: string,
  stars: number,
  moves: number,
  solveTimeSeconds = 0,
): SavedProgress {
  if (!isValidDateKey(dateKey)) {
    return prev;
  }
  const safeStars = Math.max(1, Math.min(3, Math.round(stars)));
  const safeMoves = Math.max(1, Math.round(moves));
  const safeTime =
    typeof solveTimeSeconds === 'number' &&
    Number.isFinite(solveTimeSeconds) &&
    solveTimeSeconds >= 0
      ? Math.round(solveTimeSeconds)
      : 0;

  const existingDates = prev.dailyCompletedDates ?? [];
  const dailyCompletedDates = existingDates.includes(dateKey)
    ? [...existingDates].sort()
    : [...existingDates, dateKey].sort();

  const prevDailyBest = prev.dailyBestByDate ?? {};
  const existing = prevDailyBest[dateKey];
  const nextRecord: DailyBestRecord = existing
    ? {
        stars: Math.max(existing.stars, safeStars),
        moves: Math.min(existing.moves, safeMoves),
        elapsedSeconds: Math.min(existing.elapsedSeconds, safeTime),
      }
    : {
        stars: safeStars,
        moves: safeMoves,
        elapsedSeconds: safeTime,
      };

  return {
    ...prev,
    dailyCompletedDates,
    dailyBestByDate: {
      ...prevDailyBest,
      [dateKey]: nextRecord,
    },
  };
}

export function loadProgress(): SavedProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyProgress();
    }
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      return createEmptyProgress();
    }
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const unlockedSkins = getUnlockedSkins(parsed as SavedProgress);
    const equippedSkin = getEquippedSkin({
      ...createEmptyProgress(),
      unlockedLanternSkins: unlockedSkins,
      equippedLanternSkin: parsed.equippedLanternSkin,
    });
    const spentStars =
      typeof parsed.spentStars === 'number' &&
      Number.isFinite(parsed.spentStars) &&
      parsed.spentStars >= 0
        ? Math.floor(parsed.spentStars)
        : 0;

    return {
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled !== false,
      effectsEnabled: parsed.effectsEnabled !== false,
      vibrationEnabled: parsed.vibrationEnabled !== false,
      colorBlindSymbols: Boolean(parsed.colorBlindSymbols),
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? clampVolume(parsed.masterVolume)
          : DEFAULT_VOLUME_SETTINGS.masterVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clampVolume(parsed.musicVolume)
          : DEFAULT_VOLUME_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clampVolume(parsed.sfxVolume)
          : DEFAULT_VOLUME_SETTINGS.sfxVolume,
      reducedMotion: Boolean(parsed.reducedMotion),
      tutorialSeen: Boolean(parsed.tutorialSeen),
      lastWorldId: isValidWorldId(parsed.lastWorldId)
        ? parsed.lastWorldId
        : DEFAULT_PROGRESS.lastWorldId,
      completedLevelIds: sanitizeStringArray(parsed.completedLevelIds),
      unlockedLevelIds: sanitizeStringArray(parsed.unlockedLevelIds),
      bestStarsByLevel: sanitizeNumberRecord(parsed.bestStarsByLevel),
      bestMovesByLevel: sanitizeNumberRecord(parsed.bestMovesByLevel),
      bestTimeSecondsByLevel: sanitizeNumberRecord(parsed.bestTimeSecondsByLevel, true),
      dailyCompletedDates: sanitizeDailyCompletedDates(parsed.dailyCompletedDates),
      dailyBestByDate: sanitizeDailyBestByDate(parsed.dailyBestByDate),
      spentStars,
      unlockedLanternSkins: unlockedSkins,
      equippedLanternSkin: equippedSkin,
      toolInventory: getToolInventory(parsed as SavedProgress),
      savedPostcards: sanitizeSavedPostcards(parsed.savedPostcards),
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearProgress(): SavedProgress {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return createEmptyProgress();
}
