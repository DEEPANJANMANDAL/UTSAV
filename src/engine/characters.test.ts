import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHARACTER_ORDER,
  getCharacterById,
  getCharacterDialogue,
  getCharacterForWorld,
  getCharacterList,
  resolveCharacterMood,
  type CharacterMood,
} from './characters';

test('all three festival characters exist and map cleanly to each world', () => {
  const list = getCharacterList();
  assert.deepEqual(
    list.map((c) => c.id),
    [...CHARACTER_ORDER],
  );
  assert.equal(getCharacterForWorld('diwali').name, 'Meera');
  assert.equal(getCharacterForWorld('durga-puja').name, 'Arjun');
  assert.equal(getCharacterForWorld('christmas').name, 'Clara');
  assert.equal(getCharacterById('mira').role, 'Lamp Keeper');
  assert.equal(getCharacterById('dhaki-dada').role, 'Dhaki Drummer');
  assert.equal(getCharacterById('pip').role, 'Glass Artisan');
});

test('every character has short, non-empty dialogue for idle, happy, and hint moods', () => {
  const moods: CharacterMood[] = ['idle', 'happy', 'hint'];
  for (const id of CHARACTER_ORDER) {
    const profile = getCharacterById(id);
    for (const mood of moods) {
      const lines = profile.dialogue[mood];
      assert.ok(lines.length >= 3, `${id} ${mood} should have at least 3 lines`);
      for (const line of lines) {
        assert.ok(line.trim().length > 0, `${id} ${mood} line must not be blank`);
        assert.ok(
          line.length <= 44,
          `${id} ${mood} line "${line}" should remain concise for mobile speech bubbles`,
        );
      }
      assert.equal(getCharacterDialogue(id, mood, 0), lines[0]);
      assert.equal(getCharacterDialogue(id, mood, lines.length), lines[0]);
      assert.equal(getCharacterDialogue(id, mood, -1), lines[lines.length - 1]);
    }
  }
});

test('resolveCharacterMood prioritizes happy on completion and hint when active', () => {
  assert.equal(resolveCharacterMood({ completed: false, hintActive: false }), 'idle');
  assert.equal(resolveCharacterMood({ completed: false, hintActive: true }), 'hint');
  assert.equal(resolveCharacterMood({ completed: true, hintActive: false }), 'happy');
  assert.equal(resolveCharacterMood({ completed: true, hintActive: true }), 'happy');
});
