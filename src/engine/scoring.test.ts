import assert from 'node:assert/strict';
import test from 'node:test';
import { traceLightPath } from './lightPath';
import { calculateStarRating, findHintTile, formatTimer } from './scoring';
import { LEVELS } from '../levels/levels';

test('calculateStarRating awards 3, 2, or 1 stars relative to par moves', () => {
  assert.equal(calculateStarRating(1, 1), 3);
  assert.equal(calculateStarRating(3, 3), 3);
  assert.equal(calculateStarRating(4, 3), 2);
  assert.equal(calculateStarRating(5, 3), 2);
  assert.equal(calculateStarRating(6, 3), 1);
  assert.equal(calculateStarRating(12, 3), 1);
});

test('formatTimer formats minutes and seconds cleanly', () => {
  assert.equal(formatTimer(0), '0:00');
  assert.equal(formatTimer(7), '0:07');
  assert.equal(formatTimer(65), '1:05');
  assert.equal(formatTimer(125.9), '2:05');
  assert.equal(formatTimer(-5), '0:00');
});

test('every level solution lights all targets and hint points to an unaligned mirror', () => {
  for (const level of LEVELS) {
    assert.ok(level.solution, `${level.id} should define a solution`);
    const initialHint = findHintTile(level, level.tiles);
    assert.ok(initialHint, `${level.id} should return a hint initially`);

    const solvedTiles = level.tiles.map((tile) => {
      if (tile.kind === 'mirror') {
        const solvedOrientation = level.solution?.[`${tile.col},${tile.row}`];
        if (solvedOrientation) {
          return { ...tile, orientation: solvedOrientation };
        }
      }
      return tile;
    });

    const result = traceLightPath(level.cols, level.rows, solvedTiles);
    assert.equal(
      result.allReceiversLit,
      true,
      `${level.id} solution did not light all receivers`,
    );
    assert.equal(
      findHintTile(level, solvedTiles),
      null,
      `${level.id} should have no remaining hint once solved`,
    );
  }
});
