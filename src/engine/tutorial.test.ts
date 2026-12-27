import assert from 'node:assert/strict';
import test from 'node:test';
import { traceLightPath } from './lightPath';
import {
  advanceTutorial,
  isTutorialTileAllowed,
  TUTORIAL_LEVEL,
  TUTORIAL_MIRROR_A,
  TUTORIAL_MIRROR_B,
  type TutorialStep,
} from './tutorial';

test('tutorial demo level starts unsolved and lights the diya in 2 mirror flips', () => {
  const initial = traceLightPath(
    TUTORIAL_LEVEL.cols,
    TUTORIAL_LEVEL.rows,
    TUTORIAL_LEVEL.tiles,
  );
  assert.equal(initial.allReceiversLit, false);

  const afterA = TUTORIAL_LEVEL.tiles.map((tile) =>
    tile.col === TUTORIAL_MIRROR_A.col && tile.row === TUTORIAL_MIRROR_A.row
      ? { ...tile, orientation: '\\' as const }
      : tile,
  );
  const traceA = traceLightPath(
    TUTORIAL_LEVEL.cols,
    TUTORIAL_LEVEL.rows,
    afterA,
  );
  assert.equal(traceA.allReceiversLit, false);

  const afterB = afterA.map((tile) =>
    tile.col === TUTORIAL_MIRROR_B.col && tile.row === TUTORIAL_MIRROR_B.row
      ? { ...tile, orientation: '\\' as const }
      : tile,
  );
  const traceB = traceLightPath(
    TUTORIAL_LEVEL.cols,
    TUTORIAL_LEVEL.rows,
    afterB,
  );
  assert.equal(traceB.allReceiversLit, true);
  assert.deepEqual(traceB.litReceivers, ['4,3']);
});

test('tutorial advances strictly through rotate, light, undo, hint, complete and supports replay', () => {
  let step: TutorialStep = 'rotate';

  // Wrong tile tap does not advance step 1
  step = advanceTutorial(step, {
    type: 'mirror-rotated',
    coord: TUTORIAL_MIRROR_B,
  });
  assert.equal(step, 'rotate');
  assert.equal(isTutorialTileAllowed(step, TUTORIAL_MIRROR_A), true);
  assert.equal(isTutorialTileAllowed(step, TUTORIAL_MIRROR_B), false);

  // Correct mirror A advances to light
  step = advanceTutorial(step, {
    type: 'mirror-rotated',
    coord: TUTORIAL_MIRROR_A,
  });
  assert.equal(step, 'light');
  assert.equal(isTutorialTileAllowed(step, TUTORIAL_MIRROR_B), true);

  // Lighting the diya advances to undo
  step = advanceTutorial(step, { type: 'target-lit' });
  assert.equal(step, 'undo');
  assert.equal(isTutorialTileAllowed(step, TUTORIAL_MIRROR_B), false);

  // Using hint early does not skip undo
  step = advanceTutorial(step, { type: 'hint-used' });
  assert.equal(step, 'undo');

  // Using undo advances to hint
  step = advanceTutorial(step, { type: 'undo-used' });
  assert.equal(step, 'hint');

  // Using hint completes the tutorial
  step = advanceTutorial(step, { type: 'hint-used' });
  assert.equal(step, 'complete');

  // Replay resets back to step 1 from anywhere
  assert.equal(advanceTutorial(step, { type: 'replay' }), 'rotate');
  assert.equal(advanceTutorial('undo', { type: 'replay' }), 'rotate');
});
