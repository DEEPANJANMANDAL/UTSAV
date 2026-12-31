import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDateKey,
  formatDisplayDate,
  generateDailyPuzzle,
  getDailyStreakInfo,
  shiftDateKey,
} from './dailyPuzzle';
import { traceLightPath } from './lightPath';
import { applySolutionToTiles } from './scoring';
import { createEmptyProgress, recordDailyCompletion } from './storage';

test('generateDailyPuzzle produces always-solvable puzzles across 380 consecutive days including leap day', () => {
  const start = new Date('2024-01-01T12:00:00Z');
  const seenWorlds = new Set<string>();

  for (let offset = 0; offset < 380; offset += 1) {
    const date = new Date(start.getTime() + offset * 86_400_000);
    const daily = generateDailyPuzzle(date);
    const level = daily.level;
    seenWorlds.add(level.worldId);

    assert.equal(daily.dateKey, formatDateKey(date));
    assert.equal(level.id, `daily-${daily.dateKey}`);
    assert.equal(level.isDaily, true);
    assert.equal(level.dailyDateKey, daily.dateKey);
    assert.ok(level.parMoves >= 3, `Expected parMoves >= 3 on ${daily.dateKey}`);
    assert.ok(level.solution && Object.keys(level.solution).length >= 3);

    // Must start unsolved
    const initialTrace = traceLightPath(level.cols, level.rows, level.tiles, 128, {
      gateOpen: true,
    });
    assert.equal(
      initialTrace.allReceiversLit,
      false,
      `Daily ${daily.dateKey} should not start already solved`,
    );

    // Must solve cleanly via its recorded solution
    const { tiles: solvedTiles, movesRequired } = applySolutionToTiles(level);
    assert.equal(
      movesRequired,
      level.parMoves,
      `Daily ${daily.dateKey} parMoves mismatch`,
    );

    const solvedTrace = traceLightPath(level.cols, level.rows, solvedTiles, 128, {
      gateOpen: true,
    });
    assert.equal(
      solvedTrace.allReceiversLit,
      true,
      `Daily ${daily.dateKey} failed to light all receivers`,
    );
    assert.equal(
      solvedTrace.loopDetected,
      false,
      `Daily ${daily.dateKey} created a beam loop`,
    );
    assert.equal(
      solvedTrace.wrongColorReceivers.length,
      0,
      `Daily ${daily.dateKey} had wrong-color receivers`,
    );

    if (level.worldId === 'durga-puja') {
      const closedTrace = traceLightPath(level.cols, level.rows, solvedTiles, 128, {
        gateOpen: false,
      });
      assert.equal(
        closedTrace.allReceiversLit,
        false,
        `Durga Puja daily ${daily.dateKey} gate should block closed beams`,
      );
    }
  }

  assert.equal(seenWorlds.size, 3, 'All 3 festival worlds should appear across days');
  assert.equal(formatDisplayDate('2024-02-29'), 'Feb 29');
});

test('shiftDateKey handles month, year, and leap-year boundaries accurately', () => {
  assert.equal(shiftDateKey('2024-03-01', -1), '2024-02-29');
  assert.equal(shiftDateKey('2025-03-01', -1), '2025-02-28');
  assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDateKey('2027-01-01', -1), '2026-12-31');
});

test('getDailyStreakInfo and recordDailyCompletion track consecutive streaks idempotently', () => {
  let progress = createEmptyProgress();

  // Empty state
  assert.deepEqual(getDailyStreakInfo(progress, '2026-12-29'), {
    currentStreak: 0,
    bestStreak: 0,
    solvedToday: false,
    totalDailySolved: 0,
  });

  // Solving yesterday keeps a 1-day active streak alive today before solving today
  progress = recordDailyCompletion(progress, '2026-12-28', 3, 5, 19);
  assert.deepEqual(getDailyStreakInfo(progress, '2026-12-29'), {
    currentStreak: 1,
    bestStreak: 1,
    solvedToday: false,
    totalDailySolved: 1,
  });

  // Solving earlier consecutive days builds streak retroactively cleanly
  progress = recordDailyCompletion(progress, '2026-12-27', 2, 7, 25);
  assert.deepEqual(getDailyStreakInfo(progress, '2026-12-29'), {
    currentStreak: 2,
    bestStreak: 2,
    solvedToday: false,
    totalDailySolved: 2,
  });

  // Solving today increments to 3
  progress = recordDailyCompletion(progress, '2026-12-29', 2, 6, 14);
  assert.deepEqual(getDailyStreakInfo(progress, '2026-12-29'), {
    currentStreak: 3,
    bestStreak: 3,
    solvedToday: true,
    totalDailySolved: 3,
  });

  // Re-solving today improves best record without inflating streak or solved count
  progress = recordDailyCompletion(progress, '2026-12-29', 3, 4, 11);
  assert.deepEqual(progress.dailyBestByDate?.['2026-12-29'], {
    stars: 3,
    moves: 4,
    elapsedSeconds: 11,
  });
  assert.deepEqual(getDailyStreakInfo(progress, '2026-12-29'), {
    currentStreak: 3,
    bestStreak: 3,
    solvedToday: true,
    totalDailySolved: 3,
  });

  // Skipping a day resets currentStreak while preserving bestStreak
  assert.deepEqual(getDailyStreakInfo(progress, '2026-12-31'), {
    currentStreak: 0,
    bestStreak: 3,
    solvedToday: false,
    totalDailySolved: 3,
  });
});
