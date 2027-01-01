import assert from 'node:assert/strict';
import test from 'node:test';
import { HAPTIC_PATTERNS, triggerHaptic } from './haptics';

test('triggerHaptic invokes navigator.vibrate when enabled and ignores when disabled', () => {
  const calls: Array<number | number[]> = [];
  const fakeNav = {
    vibrate: (pattern: number | number[]) => {
      calls.push(pattern);
      return true;
    },
  };

  assert.equal(triggerHaptic('tap', false, fakeNav), false);
  assert.equal(calls.length, 0);

  assert.equal(triggerHaptic('tap', true, fakeNav), true);
  assert.equal(triggerHaptic('victory', true, fakeNav), true);
  assert.deepEqual(calls, [HAPTIC_PATTERNS.tap, HAPTIC_PATTERNS.victory]);
});

test('triggerHaptic handles missing or throwing navigator.vibrate safely', () => {
  assert.equal(triggerHaptic('target', true, undefined), false);
  assert.equal(triggerHaptic('target', true, {}), false);
  assert.equal(
    triggerHaptic('reset', true, {
      vibrate: () => {
        throw new Error('blocked');
      },
    }),
    false,
  );
});
