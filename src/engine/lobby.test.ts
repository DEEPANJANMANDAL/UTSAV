import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computePlayerStats,
  getDailyPuzzle,
  getVaultBadges,
} from './lobby';
import { createEmptyProgress } from './storage';
import { LEVELS } from '../levels/levels';

test('getDailyPuzzle generates deterministically per UTC date and rotates across days', () => {
  const dayA = new Date('2026-12-27T08:00:00Z');
  const dayASecondCall = new Date('2026-12-27T23:59:59Z');
  const dayB = new Date('2026-12-28T08:00:00Z');

  const puzzle1 = getDailyPuzzle(LEVELS, dayA);
  const puzzle2 = getDailyPuzzle(LEVELS, dayASecondCall);
  const puzzle3 = getDailyPuzzle(LEVELS, dayB);

  assert.equal(puzzle1.dateKey, '2026-12-27');
  assert.equal(puzzle1.displayDate, 'Dec 27');
  assert.equal(puzzle1.level.id, 'daily-2026-12-27');
  assert.equal(puzzle1.level.isDaily, true);
  assert.equal(puzzle1.level.dailyDateKey, '2026-12-27');
  assert.equal(puzzle1.level.id, puzzle2.level.id);
  assert.deepEqual(puzzle1.level.tiles, puzzle2.level.tiles);
  assert.equal(puzzle3.dateKey, '2026-12-28');
  assert.equal(puzzle3.level.id, 'daily-2026-12-28');
  assert.notEqual(puzzle1.level.id, puzzle3.level.id);
});

test('computePlayerStats and getVaultBadges reflect saved progress accurately', () => {
  const empty = createEmptyProgress();
  const emptyStats = computePlayerStats(empty, LEVELS);
  assert.equal(emptyStats.totalLevels, 54);
  assert.equal(emptyStats.maxStars, 162);
  assert.equal(emptyStats.completedCount, 0);
  assert.equal(emptyStats.earnedStars, 0);
  assert.equal(emptyStats.perfectCount, 0);
  assert.equal(getVaultBadges(empty, LEVELS).every((b) => !b.unlocked), true);

  const diwaliIds = Array.from({ length: 18 }, (_, idx) => `diwali-${idx + 1}`);
  const bestStarsByLevel = Object.fromEntries(
    diwaliIds.map((id, idx) => [id, idx < 6 ? 3 : 2]),
  );

  const progressed = {
    ...empty,
    completedLevelIds: diwaliIds,
    bestStarsByLevel,
  };

  const stats = computePlayerStats(progressed, LEVELS);
  assert.equal(stats.completedCount, 18);
  assert.equal(stats.earnedStars, 42);
  assert.equal(stats.perfectCount, 6);
  assert.equal(stats.completionPercent, 33);

  const badges = getVaultBadges(progressed, LEVELS);
  assert.equal(badges.find((b) => b.id === 'first-spark')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'diya-keeper')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'perfect-five')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'dhak-dancer')?.unlocked, false);
  assert.equal(badges.find((b) => b.id === 'constellation')?.unlocked, true);
});
