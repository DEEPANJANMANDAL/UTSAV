import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DHAK_CYCLE_SECONDS,
  DHAK_OPEN_SECONDS,
  getDhakBeatState,
  levelHasGates,
} from './dhakBeat';
import { traceLightPath } from './lightPath';
import { applySolutionToTiles } from './scoring';
import { LEVELS } from '../levels/levels';

test('getDhakBeatState alternates open and closed windows across drum cycles', () => {
  const start = getDhakBeatState(0);
  assert.equal(start.gateOpen, true);
  assert.equal(start.beatIndex, 0);

  const midOpen = getDhakBeatState(1.0);
  assert.equal(midOpen.gateOpen, true);
  assert.equal(midOpen.beatIndex, 0);

  const closed = getDhakBeatState(DHAK_OPEN_SECONDS + 0.3);
  assert.equal(closed.gateOpen, false);
  assert.equal(closed.beatIndex, 0);

  const nextCycle = getDhakBeatState(DHAK_CYCLE_SECONDS + 0.1);
  assert.equal(nextCycle.gateOpen, true);
  assert.equal(nextCycle.beatIndex, 1);

  const negative = getDhakBeatState(-2);
  assert.equal(negative.gateOpen, true);
  assert.equal(negative.beatIndex, 0);
});

test('traceLightPath blocks beams at closed gates and passes through open gates', () => {
  const tiles = [
    { col: 0, row: 1, kind: 'emitter' as const, direction: 'right' as const },
    { col: 2, row: 1, kind: 'gate' as const, locked: true },
    { col: 4, row: 1, kind: 'receiver' as const },
  ];

  const closed = traceLightPath(5, 3, tiles, 128, { gateOpen: false });
  assert.equal(closed.blockedByGate, true);
  assert.equal(closed.allReceiversLit, false);
  assert.equal(closed.segments.at(-1)?.hitGate, true);

  const open = traceLightPath(5, 3, tiles, 128, { gateOpen: true });
  assert.equal(open.blockedByGate, false);
  assert.equal(open.allReceiversLit, true);
  assert.deepEqual(open.litReceivers, ['4,1']);
});

test('all 18 Durga Puja levels rise in difficulty, respect dhak gates, and solve at par', () => {
  const durga = LEVELS.filter((l) => l.worldId === 'durga-puja').sort(
    (a, b) => a.number - b.number,
  );
  assert.equal(durga.length, 18);

  let prevPar = 0;
  for (let i = 0; i < durga.length; i += 1) {
    const level = durga[i];
    assert.equal(level.id, `durga-puja-${i + 1}`);
    assert.equal(level.number, i + 1);
    assert.ok(level.sceneTheme && level.sceneTheme.length > 0, `${level.id} needs sceneTheme`);
    assert.ok(
      level.parMoves >= prevPar,
      `${level.id} parMoves (${level.parMoves}) should be >= ${prevPar}`,
    );
    prevPar = level.parMoves;

    if (level.number >= 3) {
      assert.equal(
        levelHasGates(level),
        true,
        `${level.id} should contain at least one dhak gate`,
      );
    }

    const initialOpen = traceLightPath(
      level.cols,
      level.rows,
      level.tiles,
      160,
      { gateOpen: true },
    );
    assert.equal(
      initialOpen.allReceiversLit,
      false,
      `${level.id} should start unsolved`,
    );

    const { tiles: solvedTiles, movesRequired } = applySolutionToTiles(level);
    assert.equal(
      movesRequired,
      level.parMoves,
      `${level.id} should require exactly parMoves (${level.parMoves}) moves, got ${movesRequired}`,
    );

    const solvedOpen = traceLightPath(
      level.cols,
      level.rows,
      solvedTiles,
      160,
      { gateOpen: true },
    );
    assert.equal(
      solvedOpen.allReceiversLit,
      true,
      `${level.id} did not light all shrine lamps when gates are open`,
    );
    assert.equal(solvedOpen.loopDetected, false, `${level.id} looped`);

    if (levelHasGates(level)) {
      const solvedClosed = traceLightPath(
        level.cols,
        level.rows,
        solvedTiles,
        160,
        { gateOpen: false },
      );
      assert.equal(
        solvedClosed.allReceiversLit,
        false,
        `${level.id} should be blocked when dhak gates are closed`,
      );
      assert.equal(
        solvedClosed.blockedByGate,
        true,
        `${level.id} should report blockedByGate when dhak gates are closed`,
      );
    }
  }

  const finale = durga[17];
  assert.equal(finale.isSandhiFinale, true);
});
