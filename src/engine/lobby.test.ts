import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computePlayerStats,
  getDailyPuzzle,
  getVaultBadges,
} from './lobby';
import { createEmptyProgress } from './storage';
import { LEVELS } from '../levels/levels';

test('getDailyPuzzle picks deterministically per UTC date and rotates across days', () => {
  const dayA = new Date('2026-12-27T08:00:00Z');
  const dayASecondCall = new Date('2026-12-27T23:59:59Z');
  const dayB = new Date('2026-12-28T08:00:00Z');

  const puzzle1 = getDailyPuzzle(LEVELS, dayA);
  const puzzle2 = getDailyPuzzle(LEVELS, dayASecondCall);
  const puzzle3 = getDailyPuzzle(LEVELS, dayB);

  assert.equal(puzzle1.dateKey, '2026-12-27');
  assert.equal(puzzle1.displayDate, 'Dec 27');
  assert.equal(puzzle1.level.id, puzzle2.level.id);
  assert.equal(puzzle3.dateKey, '2026-12-28');
  assert.ok(LEVELS.some((l) => l.id === puzzle1.level.id));
});

test('computePlayerStats and getVaultBadges reflect saved progress accurately', () => {
  const empty = createEmptyProgress();
  const emptyStats = computePlayerStats(empty, LEVELS);
  assert.equal(emptyStats.totalLevels, 24);
  assert.equal(emptyStats.maxStars, 72);
  assert.equal(emptyStats.completedCount, 0);
  assert.equal(emptyStats.earnedStars, 0);
  assert.equal(emptyStats.perfectCount, 0);
  assert.equal(getVaultBadges(empty, LEVELS).every((b) => !b.unlocked), true);

  const progressed = {
    ...empty,
    completedLevelIds: [
      'diwali-1',
      'diwali-2',
      'diwali-3',
      'diwali-4',
      'diwali-5',
      'diwali-6',
      'diwali-7',
      'diwali-8',
    ],
    bestStarsByLevel: {
      'diwali-1': 3,
      'diwali-2': 3,
      'diwali-3': 3,
      'diwali-4': 3,
      'diwali-5': 3,
      'diwali-6': 2,
      'diwali-7': 2,
      'diwali-8': 3,
    },
  };

  const stats = computePlayerStats(progressed, LEVELS);
  assert.equal(stats.completedCount, 8);
  assert.equal(stats.earnedStars, 22);
  assert.equal(stats.perfectCount, 6);
  assert.equal(stats.completionPercent, 33);

  const badges = getVaultBadges(progressed, LEVELS);
  assert.equal(badges.find((b) => b.id === 'first-spark')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'diya-keeper')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'perfect-five')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'dhak-dancer')?.unlocked, false);
  assert.equal(badges.find((b) => b.id === 'constellation')?.unlocked, false);
});
