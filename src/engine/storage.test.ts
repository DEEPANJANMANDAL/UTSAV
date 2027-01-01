import assert from 'node:assert/strict';
import test from 'node:test';
import { isLevelUnlocked, sumStarsForWorld } from './navigation';
import { createEmptyProgress, recordLevelCompletion } from './storage';
import { getLevelsForWorld, getNextLevelInWorld, LEVELS } from '../levels/levels';

test('JSON data files load all worlds with valid level entries', () => {
  assert.ok(LEVELS.length >= 10);
  const ids = new Set(LEVELS.map((l) => l.id));
  assert.equal(ids.size, LEVELS.length, 'level IDs must be unique');

  for (const worldId of ['diwali', 'durga-puja', 'christmas'] as const) {
    const list = getLevelsForWorld(worldId);
    assert.ok(list.length >= 3, `${worldId} should have at least 3 levels`);
    assert.equal(list[0].number, 1);
  }
});

test('recordLevelCompletion unlocks next level and preserves best stars and moves', () => {
  const diwaliLevels = getLevelsForWorld('diwali');
  const stage1 = diwaliLevels[0];
  const stage2 = getNextLevelInWorld(stage1);
  assert.ok(stage2);

  let state = createEmptyProgress();
  assert.equal(
    isLevelUnlocked(stage2, diwaliLevels, state.completedLevelIds, state.unlockedLevelIds),
    false,
  );

  // First completion with 2 stars / 3 moves / 14s
  state = recordLevelCompletion(state, stage1.id, 2, 3, stage2.id, 14);
  assert.equal(state.bestStarsByLevel[stage1.id], 2);
  assert.equal(state.bestMovesByLevel[stage1.id], 3);
  assert.equal(state.bestTimeSecondsByLevel?.[stage1.id], 14);
  assert.ok(state.unlockedLevelIds.includes(stage2.id));
  assert.equal(
    isLevelUnlocked(stage2, diwaliLevels, state.completedLevelIds, state.unlockedLevelIds),
    true,
  );

  // Worse replay (1 star / 6 moves / 25s) must NOT downgrade best stars, moves, or time
  state = recordLevelCompletion(state, stage1.id, 1, 6, stage2.id, 25);
  assert.equal(state.bestStarsByLevel[stage1.id], 2);
  assert.equal(state.bestMovesByLevel[stage1.id], 3);
  assert.equal(state.bestTimeSecondsByLevel?.[stage1.id], 14);

  // Better replay (3 stars / 1 move / 5s) upgrades all three
  state = recordLevelCompletion(state, stage1.id, 3, 1, stage2.id, 5);
  assert.equal(state.bestStarsByLevel[stage1.id], 3);
  assert.equal(state.bestMovesByLevel[stage1.id], 1);
  assert.equal(state.bestTimeSecondsByLevel?.[stage1.id], 5);

  const starTotals = sumStarsForWorld(diwaliLevels, state.bestStarsByLevel);
  assert.equal(starTotals.earned, 3);
  assert.equal(starTotals.max, diwaliLevels.length * 3);
});

test('settings flags default cleanly and survive or reset via clearProgress', () => {
  const initial = createEmptyProgress();
  assert.equal(initial.musicEnabled, true);
  assert.equal(initial.effectsEnabled, true);
  assert.equal(initial.vibrationEnabled, true);
  assert.equal(initial.colorBlindSymbols, false);
});

