import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCardTilt,
  createDiyaSparkBurst,
  createFireworkBurst,
  createPetalBurst,
  createSnowFlurryBurst,
  stepBurstParticles,
} from './visualEffects.ts';

test('burst generators emit expected particle kinds and stay silent under reducedMotion', () => {
  const sparks = createDiyaSparkBurst(120, 140, 10, false);
  assert.equal(sparks.length, 10);
  assert.ok(sparks.every((p) => p.kind === 'diya-spark'));

  const fireworks = createFireworkBurst(200, 100, undefined, 24, false);
  assert.equal(fireworks.length, 24);
  assert.ok(fireworks.every((p) => p.kind === 'firework'));

  const snow = createSnowFlurryBurst(80, 90, 12, false);
  assert.equal(snow.length, 12);
  assert.ok(snow.every((p) => p.kind === 'snow-crystal'));

  const petals = createPetalBurst(60, 70, 9, false);
  assert.equal(petals.length, 9);
  assert.ok(petals.every((p) => p.kind === 'petal'));

  assert.equal(createDiyaSparkBurst(0, 0, 10, true).length, 0);
  assert.equal(createFireworkBurst(0, 0, undefined, 24, true).length, 0);
  assert.equal(createSnowFlurryBurst(0, 0, 12, true).length, 0);
  assert.equal(createPetalBurst(0, 0, 9, true).length, 0);
});

test('stepBurstParticles advances motion, drops expired particles, and enforces cap', () => {
  const list = [
    ...createFireworkBurst(100, 100, undefined, 30, false),
    ...createDiyaSparkBurst(100, 100, 20, false),
  ];
  const initialX = list[0].x;
  const initialY = list[0].y;

  stepBurstParticles(list, 0.04, 32, false);
  assert.equal(list.length, 32);
  assert.notEqual(list[0].x, initialX);
  assert.notEqual(list[0].y, initialY);

  // Advance long enough for all particles to expire naturally
  for (let i = 0; i < 60; i += 1) {
    stepBurstParticles(list, 0.05, 32, false);
  }
  assert.equal(list.length, 0);
});

test('stepBurstParticles clears active bursts immediately when reducedMotion toggles true', () => {
  const list = createFireworkBurst(100, 100, undefined, 16, false);
  assert.equal(list.length, 16);
  stepBurstParticles(list, 0.016, 100, true);
  assert.equal(list.length, 0);
});

test('computeCardTilt clamps pointer offsets and flattens cleanly under reducedMotion', () => {
  const corner = computeCardTilt(3, -3, 8, false);
  assert.equal(corner.rotateY, 8);
  assert.equal(corner.rotateX, 8);
  assert.equal(corner.glintX, 100);
  assert.equal(corner.glintY, 0);

  const flat = computeCardTilt(0.7, -0.4, 8, true);
  assert.deepEqual(flat, { rotateX: 0, rotateY: 0, glintX: 50, glintY: 50 });
});
