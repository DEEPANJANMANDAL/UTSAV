import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from '../levels/levels';
import { createEmptyProgress, recordLevelCompletion } from './storage';
import {
  getFestivalFactCards,
  getSavedPostcards,
  getUnlockedCharacters,
  upsertSavedPostcard,
} from './vault';

test('getUnlockedCharacters unlocks Meera immediately, then Arjun at 3 stars and Clara at 6 stars', () => {
  let state = createEmptyProgress();
  const initialChars = getUnlockedCharacters(state, LEVELS);
  assert.equal(initialChars.find((c) => c.profile.id === 'mira')?.unlocked, true);
  assert.equal(initialChars.find((c) => c.profile.id === 'dhaki-dada')?.unlocked, false);
  assert.equal(initialChars.find((c) => c.profile.id === 'pip')?.unlocked, false);

  state = recordLevelCompletion(state, 'diwali-1', 3, 1);
  const atThreeStars = getUnlockedCharacters(state, LEVELS);
  assert.equal(atThreeStars.find((c) => c.profile.id === 'dhaki-dada')?.unlocked, true);
  assert.equal(atThreeStars.find((c) => c.profile.id === 'pip')?.unlocked, false);

  state = recordLevelCompletion(state, 'diwali-2', 3, 2);
  const atSixStars = getUnlockedCharacters(state, LEVELS);
  assert.equal(atSixStars.find((c) => c.profile.id === 'pip')?.unlocked, true);
});

test('getFestivalFactCards starts with 1 Diwali fact and unlocks additional festival facts cleanly', () => {
  let state = createEmptyProgress();
  const initialFacts = getFestivalFactCards(state, LEVELS);
  assert.equal(initialFacts.length, 9);
  assert.equal(initialFacts.filter((f) => f.unlocked).length, 1);
  assert.equal(initialFacts[0].id, 'diwali-diyas');

  state = recordLevelCompletion(state, 'diwali-2', 3, 2);
  state = recordLevelCompletion(state, 'durga-puja-3', 2, 4);
  const updatedFacts = getFestivalFactCards(state, LEVELS);
  assert.equal(updatedFacts.find((f) => f.id === 'diwali-rangoli')?.unlocked, true);
  assert.equal(updatedFacts.find((f) => f.id === 'durga-dhak')?.unlocked, true);
  assert.equal(updatedFacts.find((f) => f.id === 'durga-alpona')?.unlocked, true);
  assert.equal(updatedFacts.find((f) => f.id === 'christmas-star')?.unlocked, false);
});

test('upsertSavedPostcard stores, deduplicates by level+style, and keeps newest first', () => {
  let state = createEmptyProgress();
  assert.equal(getSavedPostcards(state).length, 0);

  state = upsertSavedPostcard(state, {
    levelId: 'diwali-1',
    worldId: 'diwali',
    stageNumber: 1,
    stageTitle: 'First Flame',
    guideName: 'Meera',
    cols: 5,
    rows: 5,
    segments: [{ from: { col: 0, row: 2 }, to: { col: 3, row: 2 }, color: 'white' }],
    style: 'rangoli',
    stars: 2,
    moves: 2,
    elapsedSeconds: 8,
    savedAt: 1000,
  });
  assert.equal(getSavedPostcards(state).length, 1);

  state = upsertSavedPostcard(state, {
    levelId: 'diwali-1',
    worldId: 'diwali',
    stageNumber: 1,
    stageTitle: 'First Flame',
    guideName: 'Meera',
    cols: 5,
    rows: 5,
    segments: [{ from: { col: 0, row: 2 }, to: { col: 3, row: 2 }, color: 'white' }],
    style: 'alpona',
    stars: 3,
    moves: 1,
    elapsedSeconds: 4,
    savedAt: 2000,
  });
  assert.equal(getSavedPostcards(state).length, 2);

  // Updating existing level+style replaces old entry without duplicating
  state = upsertSavedPostcard(state, {
    levelId: 'diwali-1',
    worldId: 'diwali',
    stageNumber: 1,
    stageTitle: 'First Flame',
    guideName: 'Meera',
    cols: 5,
    rows: 5,
    segments: [{ from: { col: 0, row: 2 }, to: { col: 3, row: 2 }, color: 'white' }],
    style: 'rangoli',
    stars: 3,
    moves: 1,
    elapsedSeconds: 3,
    savedAt: 3000,
  });
  const list = getSavedPostcards(state);
  assert.equal(list.length, 2);
  assert.equal(list[0].style, 'rangoli');
  assert.equal(list[0].stars, 3);
});
