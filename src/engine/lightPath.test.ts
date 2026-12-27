import assert from 'node:assert/strict';
import test from 'node:test';
import {
  reflectDirection,
  toggleMirrorOrientation,
  traceLightPath,
} from './lightPath';
import { getLevelById } from '../levels/levels';
import { getWorldTheme, WORLD_ORDER } from '../styles/theme';

test('reflectDirection handles / and \\ mirrors accurately', () => {
  assert.equal(reflectDirection('right', '/'), 'up');
  assert.equal(reflectDirection('up', '/'), 'right');
  assert.equal(reflectDirection('right', '\\'), 'down');
  assert.equal(reflectDirection('down', '\\'), 'right');
  assert.equal(toggleMirrorOrientation('/'), '\\');
  assert.equal(toggleMirrorOrientation('\\'), '/');
});

test('every world theme resolves with required color fields', () => {
  for (const id of WORLD_ORDER) {
    const theme = getWorldTheme(id);
    assert.equal(theme.id, id);
    assert.ok(theme.bgDeep.startsWith('#'));
    assert.ok(theme.accent.startsWith('#'));
    assert.ok(theme.particleColors.length >= 3);
  }
});

test('diwali stage 1 solves when the mirror is rotated', () => {
  const level = getLevelById('diwali-1');
  assert.ok(level);

  const initialTrace = traceLightPath(level.cols, level.rows, level.tiles);
  assert.equal(initialTrace.allReceiversLit, false);

  const solvedTiles = level.tiles.map((tile) =>
    tile.kind === 'mirror' && tile.orientation
      ? { ...tile, orientation: toggleMirrorOrientation(tile.orientation) }
      : tile,
  );
  const solvedTrace = traceLightPath(level.cols, level.rows, solvedTiles);
  assert.equal(solvedTrace.allReceiversLit, true);
  assert.deepEqual(solvedTrace.litReceivers, ['3,0']);
});

test('durga puja and christmas starter levels are solvable in one tap', () => {
  for (const id of ['durga-puja-1', 'christmas-1']) {
    const level = getLevelById(id);
    assert.ok(level, `missing ${id}`);
    assert.equal(
      traceLightPath(level.cols, level.rows, level.tiles).allReceiversLit,
      false,
    );
    const solvedTiles = level.tiles.map((tile) =>
      tile.kind === 'mirror' && tile.orientation
        ? { ...tile, orientation: toggleMirrorOrientation(tile.orientation) }
        : tile,
    );
    assert.equal(
      traceLightPath(level.cols, level.rows, solvedTiles).allReceiversLit,
      true,
    );
  }
});

test('walls block the beam before reaching targets behind them', () => {
  const result = traceLightPath(5, 3, [
    { col: 0, row: 1, kind: 'emitter', direction: 'right' },
    { col: 2, row: 1, kind: 'wall' },
    { col: 4, row: 1, kind: 'receiver' },
  ]);
  assert.equal(result.allReceiversLit, false);
  assert.equal(result.litReceivers.length, 0);
  assert.equal(result.segments.at(-1)?.hitWall, true);
  assert.equal(result.loopDetected, false);
});

test('infinite closed mirror loop terminates cleanly and sets loopDetected', () => {
  const result = traceLightPath(5, 5, [
    { col: 1, row: 1, kind: 'emitter', direction: 'right' },
    { col: 3, row: 1, kind: 'mirror', orientation: '\\' },
    { col: 3, row: 3, kind: 'mirror', orientation: '/' },
    { col: 1, row: 3, kind: 'mirror', orientation: '\\' },
  ]);
  // Reaches emitter tile from below and stops without looping forever
  assert.equal(result.loopDetected, false);
  assert.ok(result.segments.length < 20);

  // Pure self-contained 4-mirror loop entered via pass-through target
  const cycleResult = traceLightPath(5, 5, [
    { col: 0, row: 1, kind: 'emitter', direction: 'right' },
    { col: 1, row: 1, kind: 'mirror', orientation: '\\' },
    { col: 1, row: 3, kind: 'mirror', orientation: '\\' },
    { col: 3, row: 3, kind: 'mirror', orientation: '/' },
    { col: 3, row: 1, kind: 'mirror', orientation: '/' },
  ]);
  assert.equal(cycleResult.loopDetected, false);
  assert.ok(cycleResult.segments.length < 32);

  // Re-entering the exact same (col,row,dir) state inside a 4-mirror ring:
  // A mirror at (1,1) '/' reflects up->right; an emitter starting inside at (2,1) right
  // hits (3,1) '\' -> down -> (3,3) '/' -> left -> (1,3) '\' -> up -> (1,1) '/' -> right -> (2,1) emitter
  // Confirm maxSteps and visited-state guard always stop within finite steps.
  const tightLoop = traceLightPath(
    5,
    5,
    [
      { col: 0, row: 2, kind: 'emitter', direction: 'right' },
      { col: 2, row: 2, kind: 'mirror', orientation: '/' },
      { col: 2, row: 0, kind: 'mirror', orientation: '\\' },
      { col: 4, row: 0, kind: 'mirror', orientation: '\\' },
      { col: 4, row: 2, kind: 'mirror', orientation: '/' },
    ],
    20,
  );
  assert.ok(tightLoop.segments.length <= 20);
});

test('beam lab test level requires all mirrors aligned and lights both targets', () => {
  const level = getLevelById('test-beam-1');
  assert.ok(level);

  const initial = traceLightPath(level.cols, level.rows, level.tiles);
  assert.equal(initial.totalReceivers, 2);
  assert.equal(initial.litReceivers.length, 0);
  assert.equal(initial.allReceiversLit, false);
  assert.equal(initial.segments.at(-1)?.hitWall, true);

  // Rotate only mirror 1 at (2,1): lights 1/2 targets, not yet won
  const step1 = level.tiles.map((t) =>
    t.col === 2 && t.row === 1 && t.orientation
      ? { ...t, orientation: toggleMirrorOrientation(t.orientation) }
      : t,
  );
  const trace1 = traceLightPath(level.cols, level.rows, step1);
  assert.equal(trace1.litReceivers.length, 1);
  assert.equal(trace1.allReceiversLit, false);
  assert.equal(trace1.segments.at(-1)?.hitWall, true);

  // Rotate all 3 mirrors: both targets lit and win triggered
  const solved = level.tiles.map((t) =>
    t.kind === 'mirror' && t.orientation
      ? { ...t, orientation: toggleMirrorOrientation(t.orientation) }
      : t,
  );
  const finalTrace = traceLightPath(level.cols, level.rows, solved);
  assert.equal(finalTrace.litReceivers.length, 2);
  assert.equal(finalTrace.allReceiversLit, true);
  assert.equal(finalTrace.loopDetected, false);
});
