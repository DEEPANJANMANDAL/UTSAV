import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../levels/levels';
import { computeDetailedStats, filterCompletedStages } from './stats';
import { createEmptyProgress, recordLevelCompletion } from './storage';

test('computeDetailedStats handles empty progress without synthetic metrics', () => {
  const empty = createEmptyProgress();
  const detailed = computeDetailedStats(empty, LEVELS);

  assert.equal(detailed.completedCount, 0);
  assert.equal(detailed.totalLevels, 54);
  assert.equal(detailed.earnedStars, 0);
  assert.equal(detailed.maxStars, 162);
  assert.equal(detailed.avgSolveSeconds, null);
  assert.equal(detailed.fastestSolve, null);
  assert.equal(detailed.optimalRatioPercent, null);
  assert.equal(detailed.worldStars.length, 3);
  assert.ok(detailed.worldStars.every((w) => w.earnedStars === 0 && w.avgMoves === null));
  assert.equal(filterCompletedStages(detailed.stageMetrics, 'all').length, 0);
});

test('computeDetailedStats aggregates real stars per world, solve times, and moves cleanly', () => {
  let state = createEmptyProgress();
  state = recordLevelCompletion(state, 'diwali-1', 3, 1, 'diwali-2', 4);
  state = recordLevelCompletion(state, 'diwali-2', 2, 4, 'diwali-3', 16);
  state = recordLevelCompletion(state, 'durga-puja-1', 3, 1, 'durga-puja-2', 6);
  // Re-clearing diwali-2 faster in fewer moves should improve bests cleanly
  state = recordLevelCompletion(state, 'diwali-2', 3, 2, 'diwali-3', 9);

  const detailed = computeDetailedStats(state, LEVELS);
  assert.equal(detailed.completedCount, 3);
  assert.equal(detailed.earnedStars, 9);
  assert.equal(detailed.totalMoves, 4);
  assert.equal(detailed.totalTimeSeconds, 19);
  assert.equal(detailed.avgSolveSeconds, 6);
  assert.equal(detailed.fastestSolve?.levelId, 'diwali-1');
  assert.equal(detailed.fastestSolve?.bestTimeSeconds, 4);
  assert.equal(detailed.optimalRatioPercent, 100);

  const diwali = detailed.worldStars.find((w) => w.worldId === 'diwali');
  const durga = detailed.worldStars.find((w) => w.worldId === 'durga-puja');
  const christmas = detailed.worldStars.find((w) => w.worldId === 'christmas');

  assert.equal(diwali?.earnedStars, 6);
  assert.equal(diwali?.completedCount, 2);
  assert.equal(diwali?.avgTimeSeconds, 7);
  assert.equal(diwali?.avgMoves, 1.5);
  assert.equal(durga?.earnedStars, 3);
  assert.equal(christmas?.earnedStars, 0);

  assert.equal(filterCompletedStages(detailed.stageMetrics, 'diwali').length, 2);
  assert.equal(filterCompletedStages(detailed.stageMetrics, 'durga-puja').length, 1);
  assert.equal(filterCompletedStages(detailed.stageMetrics, 'christmas').length, 0);
});

test('computeDetailedStats falls back to savedPostcards elapsedSeconds for prior clears', () => {
  const empty = createEmptyProgress();
  const state = {
    ...recordLevelCompletion(empty, 'christmas-1', 3, 2),
    savedPostcards: [
      {
        id: 'christmas-1:snowflake',
        levelId: 'christmas-1',
        worldId: 'christmas' as const,
        stageNumber: 1,
        stageTitle: 'Candle Window',
        guideName: 'Clara',
        cols: 5,
        rows: 5,
        segments: [],
        style: 'snowflake' as const,
        stars: 3,
        moves: 2,
        elapsedSeconds: 12,
        savedAt: 100,
      },
    ],
  };

  const detailed = computeDetailedStats(state, LEVELS);
  assert.equal(detailed.avgSolveSeconds, 12);
  assert.equal(detailed.fastestSolve?.levelId, 'christmas-1');
  assert.equal(detailed.fastestSolve?.bestTimeSeconds, 12);
});
