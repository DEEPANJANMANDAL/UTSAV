import { countArrowRotations, tileKey } from './lightPath';
import type {
  Direction,
  GridCoord,
  LevelDefinition,
  MirrorOrientation,
  TileConfig,
} from './types';

/** Star rating awarded relative to a stage's target par moves. */
export type StarRating = 1 | 2 | 3;

/** Awards 3 stars at/under par, 2 stars within par + 2 moves, and 1 star otherwise. */
export function calculateStarRating(moves: number, parMoves: number): StarRating {
  const safePar = Math.max(1, parMoves);
  if (moves <= safePar) {
    return 3;
  }
  if (moves <= safePar + 2) {
    return 2;
  }
  return 1;
}

/** Formats elapsed seconds as `m:ss` (clamped to non-negative whole seconds). */
export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/** Returns the first unlocked tile whose current orientation differs from the saved solution. */
export function findHintTile(
  level: LevelDefinition,
  currentTiles: readonly TileConfig[],
): GridCoord | null {
  if (!level.solution) {
    return null;
  }

  for (const tile of currentTiles) {
    if (tile.locked) continue;
    const target = level.solution[tileKey(tile.col, tile.row)];
    if (!target) continue;

    if (
      (tile.kind === 'mirror' || tile.kind === 'splitter') &&
      tile.orientation &&
      tile.orientation !== target
    ) {
      return { col: tile.col, row: tile.row };
    }

    if (
      tile.kind === 'arrow' &&
      tile.direction &&
      tile.direction !== target
    ) {
      return { col: tile.col, row: tile.row };
    }
  }

  return null;
}

export function applySolutionToTiles(
  level: LevelDefinition,
  tiles: readonly TileConfig[] = level.tiles,
): { tiles: TileConfig[]; movesRequired: number } {
  let movesRequired = 0;
  const next = tiles.map((tile) => {
    const target = level.solution?.[tileKey(tile.col, tile.row)];
    if (!target || tile.locked) {
      return { ...tile };
    }
    if (
      (tile.kind === 'mirror' || tile.kind === 'splitter') &&
      (target === '/' || target === '\\')
    ) {
      if (tile.orientation !== target) {
        movesRequired += 1;
      }
      return { ...tile, orientation: target as MirrorOrientation };
    }
    if (
      tile.kind === 'arrow' &&
      tile.direction &&
      (target === 'up' || target === 'right' || target === 'down' || target === 'left')
    ) {
      movesRequired += countArrowRotations(tile.direction, target as Direction);
      return { ...tile, direction: target as Direction };
    }
    return { ...tile };
  });

  return { tiles: next, movesRequired };
}
