import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../levels/levels';
import { traceLightPath } from './lightPath';
import { applySolutionToTiles } from './scoring';
import {
  getStageTutorialConfig,
  isFirstStageTutorialLevel,
} from './stageTutorial';
import { TUTORIAL_LEVEL } from './tutorial';

test('getStageTutorialConfig returns configs strictly for level 1 of all 3 worlds', () => {
  const enabledLevels = LEVELS.filter((l) => getStageTutorialConfig(l) !== null);
  assert.deepEqual(
    enabledLevels.map((l) => l.id).sort(),
    ['christmas-1', 'diwali-1', 'durga-puja-1'],
  );

  for (const level of LEVELS) {
    if (level.number > 1) {
      assert.equal(isFirstStageTutorialLevel(level), false);
      assert.equal(getStageTutorialConfig(level), null);
    }
  }

  assert.equal(getStageTutorialConfig(TUTORIAL_LEVEL), null);
});

test('each Stage 1 demo tutorial highlights an unaligned reflector aligned with its multi-move solution', () => {
  for (const id of ['diwali-1', 'durga-puja-1', 'christmas-1'] as const) {
    const level = LEVELS.find((l) => l.id === id);
    assert.ok(level);
    const config = getStageTutorialConfig(level);
    assert.ok(config);

    const targetTile = level.tiles.find(
      (t) => t.col === config.targetCoord.col && t.row === config.targetCoord.row,
    );
    assert.ok(targetTile, `${id} demo target should exist`);
    assert.notEqual(
      targetTile.orientation,
      config.desiredOrientation,
      `${id} demo target should begin unaligned`,
    );

    const { tiles: solvedTiles, movesRequired } = applySolutionToTiles(level);
    assert.equal(movesRequired, level.parMoves);
    const result = traceLightPath(level.cols, level.rows, solvedTiles);
    assert.equal(result.allReceiversLit, true, `${id} should solve cleanly with its solution`);
  }
});
