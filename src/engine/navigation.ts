import type { BodyGameState, LevelDefinition, ScreenId } from './types';

export function getBackScreen(current: ScreenId): ScreenId {
  switch (current) {
    case 'worlds':
      return 'title';
    case 'levels':
      return 'worlds';
    case 'play':
      return 'levels';
    case 'stats':
    case 'settings':
      return 'title';
    case 'landing':
      return 'landing';
    case 'title':
    default:
      return 'title';
  }
}

export function getBodyGameState(
  screen: ScreenId,
  paused: boolean,
  levelComplete: boolean,
): BodyGameState {
  if (screen !== 'play') {
    return 'title';
  }
  if (levelComplete) {
    return 'gameover';
  }
  if (paused) {
    return 'paused';
  }
  return 'playing';
}

export function isLevelUnlocked(
  level: LevelDefinition,
  worldLevels: LevelDefinition[],
  completedLevelIds: readonly string[],
  unlockedLevelIds: readonly string[] = [],
): boolean {
  if (
    level.unlockedByDefault ||
    level.number === 1 ||
    unlockedLevelIds.includes(level.id)
  ) {
    return true;
  }
  const previous = worldLevels.find((item) => item.number === level.number - 1);
  if (!previous) {
    return false;
  }
  return completedLevelIds.includes(previous.id);
}

export function countCompletedInWorld(
  worldLevels: LevelDefinition[],
  completedLevelIds: readonly string[],
): number {
  const completed = new Set(completedLevelIds);
  return worldLevels.reduce(
    (count, level) => (completed.has(level.id) ? count + 1 : count),
    0,
  );
}

export function sumStarsForWorld(
  worldLevels: LevelDefinition[],
  bestStarsByLevel: Record<string, number>,
): { earned: number; max: number } {
  let earned = 0;
  for (const level of worldLevels) {
    earned += Math.max(0, Math.min(3, bestStarsByLevel[level.id] ?? 0));
  }
  return { earned, max: worldLevels.length * 3 };
}
