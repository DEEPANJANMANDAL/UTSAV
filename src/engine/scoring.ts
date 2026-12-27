import { tileKey } from './lightPath';
import type { GridCoord, LevelDefinition, TileConfig } from './types';

export type StarRating = 1 | 2 | 3;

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

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function findHintTile(
  level: LevelDefinition,
  currentTiles: readonly TileConfig[],
): GridCoord | null {
  if (!level.solution) {
    return null;
  }

  for (const tile of currentTiles) {
    if (tile.kind !== 'mirror' || tile.locked || !tile.orientation) {
      continue;
    }
    const target = level.solution[tileKey(tile.col, tile.row)];
    if (target && tile.orientation !== target) {
      return { col: tile.col, row: tile.row };
    }
  }

  return null;
}
