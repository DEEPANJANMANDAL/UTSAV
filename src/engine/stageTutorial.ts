import { getCharacterForWorld } from './characters';
import { tileKey } from './lightPath';
import type {
  Direction,
  GridCoord,
  LevelDefinition,
  MirrorOrientation,
  TileSolutionValue,
} from './types';

export interface StageTutorialConfig {
  levelId: 'diwali-1' | 'durga-puja-1' | 'christmas-1';
  worldId: LevelDefinition['worldId'];
  guideName: string;
  headline: string;
  instruction: string;
  targetCoord: GridCoord;
  desiredOrientation: TileSolutionValue;
}

const FIRST_LEVEL_COPY: Record<
  StageTutorialConfig['levelId'],
  { headline: string; instruction: string; targetCoord: GridCoord }
> = {
  'diwali-1': {
    headline: 'Demo Guide · Courtyard Mirrors',
    instruction:
      'Tap the glowing mirror to bounce light toward the next corner. Align all 3 reflectors—tap Hint anytime if stuck!',
    targetCoord: { col: 3, row: 4 },
  },
  'durga-puja-1': {
    headline: 'Demo Guide · Morning Conch',
    instruction:
      'Tap the glowing mirror to steer the beam past the pillars. Solve all reflectors or tap Hint for a clue!',
    targetCoord: { col: 1, row: 3 },
  },
  'christmas-1': {
    headline: 'Demo Guide · Silent Star',
    instruction:
      'Tap the glowing mirror to weave starlight around the snow walls—tap Hint whenever you need guidance!',
    targetCoord: { col: 1, row: 2 },
  },
};

export function isFirstStageTutorialLevel(level: LevelDefinition): boolean {
  return (
    level.number === 1 &&
    (level.id === 'diwali-1' ||
      level.id === 'durga-puja-1' ||
      level.id === 'christmas-1')
  );
}

export function getStageTutorialConfig(
  level: LevelDefinition,
): StageTutorialConfig | null {
  if (!isFirstStageTutorialLevel(level) || !level.solution) {
    return null;
  }

  const levelId = level.id as StageTutorialConfig['levelId'];
  const copy = FIRST_LEVEL_COPY[levelId];
  const desired =
    level.solution[tileKey(copy.targetCoord.col, copy.targetCoord.row)] ??
    Object.values(level.solution)[0];
  if (!desired) return null;

  const targetTile = level.tiles.find(
    (t) => t.col === copy.targetCoord.col && t.row === copy.targetCoord.row,
  );
  const coord = targetTile ? copy.targetCoord : (() => {
    const firstKey = Object.keys(level.solution)[0];
    const [cStr, rStr] = firstKey.split(',');
    return { col: Number(cStr), row: Number(rStr) };
  })();

  const guide = getCharacterForWorld(level.worldId);

  return {
    levelId,
    worldId: level.worldId,
    guideName: guide.name,
    headline: copy.headline,
    instruction: copy.instruction,
    targetCoord: coord,
    desiredOrientation: desired as MirrorOrientation | Direction,
  };
}
