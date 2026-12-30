import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countCompletedInWorld,
  getBackScreen,
  getBodyGameState,
  isLevelUnlocked,
} from './navigation';
import { getLevelsForWorld } from '../levels/levels';

test('back navigation follows screen hierarchy', () => {
  assert.equal(getBackScreen('landing'), 'landing');
  assert.equal(getBackScreen('title'), 'title');
  assert.equal(getBackScreen('worlds'), 'title');
  assert.equal(getBackScreen('levels'), 'worlds');
  assert.equal(getBackScreen('play'), 'levels');
  assert.equal(getBackScreen('stats'), 'title');
  assert.equal(getBackScreen('settings'), 'title');
});

test('body dataset state maps accurately from screen, pause, and completion', () => {
  assert.equal(getBodyGameState('landing', false, false), 'title');
  assert.equal(getBodyGameState('title', false, false), 'title');
  assert.equal(getBodyGameState('worlds', false, false), 'title');
  assert.equal(getBodyGameState('play', false, false), 'playing');
  assert.equal(getBodyGameState('play', true, false), 'paused');
  assert.equal(getBodyGameState('play', false, true), 'gameover');
});

test('level unlock requires previous stage completion', () => {
  const diwaliLevels = getLevelsForWorld('diwali');
  assert.equal(isLevelUnlocked(diwaliLevels[0], diwaliLevels, []), true);
  assert.equal(isLevelUnlocked(diwaliLevels[1], diwaliLevels, []), false);
  assert.equal(
    isLevelUnlocked(diwaliLevels[1], diwaliLevels, ['diwali-1']),
    true,
  );
  assert.equal(
    isLevelUnlocked(diwaliLevels[2], diwaliLevels, ['diwali-1']),
    false,
  );
  assert.equal(countCompletedInWorld(diwaliLevels, ['diwali-1']), 1);
});
