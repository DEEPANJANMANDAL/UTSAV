import assert from 'node:assert/strict';
import test from 'node:test';
import {
  combineLightColors,
  receiverMatchesColor,
  traceLightPath,
} from './lightPath';
import { LEVELS } from '../levels/levels';

test('combineLightColors blends red and green into yellow', () => {
  assert.equal(combineLightColors(new Set(['red'])), 'red');
  assert.equal(combineLightColors(new Set(['green'])), 'green');
  assert.equal(combineLightColors(new Set(['red', 'green'])), 'yellow');
  assert.equal(combineLightColors(new Set(['white'])), 'white');
  assert.equal(combineLightColors(new Set(['white', 'red'])), 'red');
  assert.equal(combineLightColors(new Set(['white', 'green'])), 'green');
});

test('receiverMatchesColor enforces exact bauble colour requirements', () => {
  assert.equal(receiverMatchesColor(undefined, new Set(['white'])), true);
  assert.equal(receiverMatchesColor('red', new Set(['red'])), true);
  assert.equal(receiverMatchesColor('red', new Set(['green'])), false);
  assert.equal(receiverMatchesColor('red', new Set(['white'])), false);
  assert.equal(receiverMatchesColor('red', new Set(['red', 'green'])), false);
  assert.equal(receiverMatchesColor('green', new Set(['green'])), true);
  assert.equal(receiverMatchesColor('green', new Set(['red'])), false);
  assert.equal(receiverMatchesColor('yellow', new Set(['red'])), false);
  assert.equal(receiverMatchesColor('yellow', new Set(['green'])), false);
  assert.equal(receiverMatchesColor('yellow', new Set(['red', 'green'])), true);
});

test('ornaments tint passing beams and wrong colours report in wrongColorReceivers', () => {
  const tiles = [
    { col: 0, row: 1, kind: 'emitter' as const, direction: 'right' as const },
    { col: 1, row: 1, kind: 'ornament' as const, color: 'green' as const },
    { col: 3, row: 1, kind: 'receiver' as const, color: 'red' as const },
  ];
  const trace = traceLightPath(5, 3, tiles);
  assert.equal(trace.allReceiversLit, false);
  assert.deepEqual(trace.litReceivers, []);
  assert.deepEqual(trace.wrongColorReceivers, ['3,1']);
  assert.equal(trace.receiverColors['3,1'], 'green');
});

test('red and green beams converging on a yellow bauble combine to light it', () => {
  const tiles = [
    { col: 0, row: 2, kind: 'emitter' as const, direction: 'right' as const },
    { col: 1, row: 2, kind: 'ornament' as const, color: 'red' as const },
    { col: 2, row: 0, kind: 'emitter' as const, direction: 'down' as const },
    { col: 2, row: 1, kind: 'ornament' as const, color: 'green' as const },
    { col: 2, row: 2, kind: 'receiver' as const, color: 'yellow' as const },
  ];
  const trace = traceLightPath(5, 5, tiles);
  assert.equal(trace.allReceiversLit, true);
  assert.equal(trace.receiverColors['2,2'], 'yellow');
  assert.deepEqual(trace.wrongColorReceivers, []);
  assert.deepEqual(trace.mixedCoords, [{ col: 2, row: 2 }]);
});

test('all 8 Christmas levels rise in difficulty, match ornament colours, and solve at par', () => {
  const christmas = LEVELS.filter((l) => l.worldId === 'christmas').sort(
    (a, b) => a.number - b.number,
  );
  assert.equal(christmas.length, 8);

  let prevPar = 0;
  for (let i = 0; i < christmas.length; i += 1) {
    const level = christmas[i];
    assert.equal(level.id, `christmas-${i + 1}`);
    assert.equal(level.number, i + 1);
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

    let flips = 0;
    const solvedTiles = level.tiles.map((tile) => {
      if (tile.kind === 'mirror') {
        const target = level.solution?.[`${tile.col},${tile.row}`];
        assert.ok(
          target,
          `${level.id} mirror at ${tile.col},${tile.row} needs solution`,
        );
        if (tile.orientation !== target) {
          flips += 1;
        }
        return { ...tile, orientation: target };
      }
      return tile;
    });

    assert.equal(
      flips,
      level.parMoves,
      `${level.id} should require exactly parMoves (${level.parMoves}) flips, got ${flips}`,
    );

    const solvedTrace = traceLightPath(level.cols, level.rows, solvedTiles);
    assert.equal(
      solvedTrace.allReceiversLit,
      true,
      `${level.id} did not light all baubles with correct colours`,
    );
    assert.deepEqual(
      solvedTrace.wrongColorReceivers,
      [],
      `${level.id} has wrong-colour baubles when solved`,
    );
    assert.equal(solvedTrace.loopDetected, false, `${level.id} looped`);
  }

  const finale = christmas[7];
  assert.equal(finale.isTreeStarFinale, true);
  assert.ok(
    finale.tiles.some((t) => t.isTreeStar && t.color === 'yellow'),
    'christmas-8 should contain a yellow tree star receiver',
  );
});
