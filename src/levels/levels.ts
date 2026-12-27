import christmasData from './data/christmas.json';
import diwaliData from './data/diwali.json';
import durgaPujaData from './data/durga-puja.json';
import type { LevelDefinition } from '../engine/types';
import type { WorldId } from '../styles/theme';

const LEVELS_BY_WORLD: Record<WorldId, LevelDefinition[]> = {
  diwali: diwaliData as unknown as LevelDefinition[],
  'durga-puja': durgaPujaData as unknown as LevelDefinition[],
  christmas: christmasData as unknown as LevelDefinition[],
};

export const LEVELS: LevelDefinition[] = [
  ...LEVELS_BY_WORLD.diwali,
  ...LEVELS_BY_WORLD['durga-puja'],
  ...LEVELS_BY_WORLD.christmas,
];

export function getLevelsForWorld(worldId: WorldId): LevelDefinition[] {
  const list = LEVELS_BY_WORLD[worldId] ?? [];
  return [...list].sort((a, b) => a.number - b.number);
}

export function getLevelById(levelId: string): LevelDefinition | undefined {
  return LEVELS.find((level) => level.id === levelId);
}

export function getNextLevelInWorld(
  level: LevelDefinition,
): LevelDefinition | undefined {
  const list = getLevelsForWorld(level.worldId);
  const idx = list.findIndex((item) => item.id === level.id);
  if (idx === -1 || idx >= list.length - 1) {
    return undefined;
  }
  return list[idx + 1];
}
