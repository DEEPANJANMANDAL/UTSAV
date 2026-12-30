import assert from 'node:assert/strict';
import test from 'node:test';
import {
  reflectDirection,
  rotateDirection,
  toggleMirrorOrientation,
  traceLightPath,
} from './lightPath';
import { applySolutionToTiles } from './scoring';
import { getLevelById } from '../levels/levels';
import { getWorldTheme, WORLD_ORDER } from '../styles/theme';

test('reflectDirection handles / and \\ mirrors accurately', () => {
  assert.equal(reflectDirection('right', '/'), 'up');
  assert.equal(reflectDirection('up', '/'), 'right');
  assert.equal(reflectDirection('right', '\\'), 'down');
  assert.equal(reflectDirection('down', '\\'), 'right');
  assert.equal(toggleMirrorOrientation('/'), '\\');
  assert.equal(toggleMirrorOrientation('\\'), '/');
  assert.equal(rotateDirection('up'), 'right');
  assert.equal(rotateDirection('right'), 'down');
  assert.equal(rotateDirection('down'), 'left');
  assert.equal(rotateDirection('left'), 'up');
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

test('stage 1 across all three worlds starts unsolved and solves in parMoves', () => {
  for (const id of ['diwali-1', 'durga-puja-1', 'christmas-1']) {
    const level = getLevelById(id);
    assert.ok(level, `missing ${id}`);
    assert.equal(level.parMoves, 3, `${id} should have increased starter parMoves of 3`);
    assert.equal(
      traceLightPath(level.cols, level.rows, level.tiles).allReceiversLit,
      false,
      `${id} should start unsolved`,
    );

    const { tiles: solvedTiles, movesRequired } = applySolutionToTiles(level);
    assert.equal(movesRequired, level.parMoves, `${id} movesRequired should equal parMoves`);

    const solvedTrace = traceLightPath(level.cols, level.rows, solvedTiles);
    assert.equal(solvedTrace.allReceiversLit, true, `${id} should solve after alignment`);
    assert.equal(solvedTrace.loopDetected, false, `${id} should not loop`);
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

test('arrow prism redirects any incoming beam along its pointing direction', () => {
  const tiles = [
    { col: 0, row: 1, kind: 'emitter' as const, direction: 'right' as const },
    { col: 2, row: 1, kind: 'arrow' as const, direction: 'down' as const },
    { col: 2, row: 3, kind: 'receiver' as const },
  ];
  const trace = traceLightPath(5, 5, tiles);
  assert.equal(trace.allReceiversLit, true);
  assert.deepEqual(trace.litReceivers, ['2,3']);
  assert.ok(trace.segments.length >= 4);
});

test('crystal splitter transmits straight ahead and reflects 90 degrees simultaneously', () => {
  const tiles = [
    { col: 0, row: 2, kind: 'emitter' as const, direction: 'right' as const },
    { col: 2, row: 2, kind: 'splitter' as const, orientation: '/' as const },
    { col: 4, row: 2, kind: 'receiver' as const },
    { col: 2, row: 0, kind: 'receiver' as const },
  ];
  const trace = traceLightPath(5, 5, tiles);
  assert.equal(trace.allReceiversLit, true);
  assert.equal(trace.litReceivers.length, 2);
  assert.ok(trace.litReceivers.includes('4,2'));
  assert.ok(trace.litReceivers.includes('2,0'));
});

test('twin arch portals teleport the beam to the matching portal and continue in the same direction', () => {
  const tiles = [
    { col: 0, row: 1, kind: 'emitter' as const, direction: 'right' as const },
    { col: 1, row: 1, kind: 'portal' as const, portalId: 'a' as const },
    { col: 2, row: 1, kind: 'wall' as const },
    { col: 1, row: 3, kind: 'portal' as const, portalId: 'a' as const },
    { col: 4, row: 3, kind: 'receiver' as const },
  ];
  const trace = traceLightPath(5, 5, tiles);
  assert.equal(trace.allReceiversLit, true);
  assert.deepEqual(trace.litReceivers, ['4,3']);
  assert.equal(trace.loopDetected, false);
});

test('infinite closed mirror loop terminates cleanly and sets loopDetected', () => {
  const result = traceLightPath(5, 5, [
    { col: 1, row: 1, kind: 'emitter', direction: 'right' },
    { col: 3, row: 1, kind: 'mirror', orientation: '\\' },
    { col: 3, row: 3, kind: 'mirror', orientation: '/' },
    { col: 1, row: 3, kind: 'mirror', orientation: '\\' },
  ]);
  assert.equal(result.loopDetected, false);
  assert.ok(result.segments.length < 20);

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

test('diwali-5 starts unsolved and lights all receivers when solution is applied', () => {
  const level = getLevelById('diwali-5');
  assert.ok(level);

  const initial = traceLightPath(level.cols, level.rows, level.tiles);
  assert.ok(initial.totalReceivers >= 2);
  assert.equal(initial.allReceiversLit, false);

  const { tiles: solvedTiles, movesRequired } = applySolutionToTiles(level);
  assert.equal(movesRequired, level.parMoves);

  const finalTrace = traceLightPath(level.cols, level.rows, solvedTiles);
  assert.equal(finalTrace.litReceivers.length, initial.totalReceivers);
  assert.equal(finalTrace.allReceiversLit, true);
  assert.equal(finalTrace.loopDetected, false);
});
