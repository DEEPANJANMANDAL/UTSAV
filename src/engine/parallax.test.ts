import assert from 'node:assert/strict';
import test from 'node:test';
import {
  blendParallax,
  clampParallax,
  computeAmbientDrift,
  computeLayerShift,
} from './parallax';

test('clampParallax bounds inputs cleanly to [-1, 1]', () => {
  assert.equal(clampParallax(2.5), 1);
  assert.equal(clampParallax(-3.2), -1);
  assert.equal(clampParallax(0.4), 0.4);
  assert.equal(clampParallax(Number.NaN), 0);
});

test('computeLayerShift scales linearly with depth and stays zero at depth 0', () => {
  const offset = { x: 0.5, y: -1 };
  assert.deepEqual(computeLayerShift(offset, 0, 40, 16), { x: 0, y: 0 });
  const far = computeLayerShift(offset, 0.25, 40, 16);
  const near = computeLayerShift(offset, 0.9, 40, 16);
  assert.ok(near.x > far.x && far.x > 0);
  assert.ok(Math.abs(near.y) > Math.abs(far.y) && near.y < 0);
  assert.equal(far.x, 5);
  assert.equal(far.y, -4);
});

test('computeAmbientDrift stays bounded and zeroes under reducedMotion', () => {
  assert.deepEqual(computeAmbientDrift(4.2, true), { x: 0, y: 0 });
  for (let t = 0; t < 40; t += 1.7) {
    const d = computeAmbientDrift(t, false);
    assert.ok(Math.abs(d.x) <= 0.6);
    assert.ok(Math.abs(d.y) <= 0.3);
  }
});

test('blendParallax combines pointer and ambient drift and zeroes under reducedMotion', () => {
  const pointer = { x: 0.8, y: -0.4 };
  const ambient = { x: 0.2, y: 0.1 };
  assert.deepEqual(blendParallax(pointer, ambient, 1, true), { x: 0, y: 0 });
  const blended = blendParallax(pointer, ambient, 0.8, false);
  assert.ok(blended.x > 0.6 && blended.x <= 1);
  assert.ok(blended.y < 0 && blended.y >= -1);
});
