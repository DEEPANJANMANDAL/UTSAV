import assert from 'node:assert/strict';
import test from 'node:test';
import { traceLightPath } from './lightPath';
import {
  applySolutionToTiles,
  calculateStarRating,
  findHintTile,
  formatTimer,
} from './scoring';
import { PUZZLE_EQUIPMENT } from './equipment';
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

test('every level solution across all 54 stages lights all targets and hint points to an unaligned piece', () => {
  assert.equal(LEVELS.length, 54);
  for (const level of LEVELS) {
    assert.ok(level.solution, `${level.id} should define a solution`);
    const initialHint = findHintTile(level, level.tiles);
    assert.ok(initialHint, `${level.id} should return a hint initially`);

    const { tiles: solvedTiles } = applySolutionToTiles(level);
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

test('all 18 Diwali levels rise in difficulty and solve in exactly parMoves with no loops', () => {
  const diwali = LEVELS.filter((l) => l.worldId === 'diwali').sort(
    (a, b) => a.number - b.number,
  );
  assert.equal(diwali.length, 18);

  let prevPar = 0;
  for (let i = 0; i < diwali.length; i += 1) {
    const level = diwali[i];
    assert.equal(level.id, `diwali-${i + 1}`);
    assert.equal(level.number, i + 1);
    assert.ok(level.sceneTheme && level.sceneTheme.length > 0, `${level.id} needs sceneTheme`);
    assert.ok(
      level.parMoves >= prevPar,
      `${level.id} parMoves (${level.parMoves}) should be >= ${prevPar}`,
    );
    prevPar = level.parMoves;

    const initialTrace = traceLightPath(level.cols, level.rows, level.tiles);
    assert.equal(
      initialTrace.allReceiversLit,
      false,
      `${level.id} should start unsolved`,
    );

    const { tiles: solvedTiles, movesRequired } = applySolutionToTiles(level);
    assert.equal(
      movesRequired,
      level.parMoves,
      `${level.id} should require exactly parMoves (${level.parMoves}) moves, got ${movesRequired}`,
    );

    const solvedTrace = traceLightPath(level.cols, level.rows, solvedTiles);
    assert.equal(solvedTrace.allReceiversLit, true, `${level.id} not solved`);
    assert.equal(solvedTrace.loopDetected, false, `${level.id} looped`);
  }
});

test('PUZZLE_EQUIPMENT documents all early and advanced optical equipment', () => {
  const ids = PUZZLE_EQUIPMENT.map((item) => item.id);
  assert.deepEqual(ids, ['mirror', 'arrow', 'splitter', 'portal', 'gate', 'ornament']);
});
