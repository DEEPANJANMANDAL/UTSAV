import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSymmetricArt,
  getDefaultArtStyleForWorld,
  getPostcardFilename,
} from './postcardArt';
import type { BeamSegment } from './types';

const SAMPLE_PATH: BeamSegment[] = [
  { from: { col: 0, row: 2 }, to: { col: 3, row: 2 }, color: 'white' },
  { from: { col: 3, row: 2 }, to: { col: 3, row: 0 }, color: 'white' },
];

test('maps worlds to default postcard art styles', () => {
  assert.equal(getDefaultArtStyleForWorld('diwali'), 'rangoli');
  assert.equal(getDefaultArtStyleForWorld('durga-puja'), 'alpona');
  assert.equal(getDefaultArtStyleForWorld('christmas'), 'snowflake');
});

test('generates expected 8-fold and 6-fold mirrored stroke counts', () => {
  const rangoli = buildSymmetricArt(5, 5, SAMPLE_PATH, 'rangoli');
  assert.equal(rangoli.folds, 8);
  assert.equal(rangoli.strokes.length, SAMPLE_PATH.length * 8 * 2);

  const alpona = buildSymmetricArt(5, 5, SAMPLE_PATH, 'alpona');
  assert.equal(alpona.folds, 8);
  assert.equal(alpona.strokes.length, SAMPLE_PATH.length * 8 * 2);

  const snowflake = buildSymmetricArt(5, 5, SAMPLE_PATH, 'snowflake');
  assert.equal(snowflake.folds, 6);
  assert.equal(snowflake.strokes.length, SAMPLE_PATH.length * 6 * 2);
});

test('keeps all generated stroke and node points bounded inside unit disk', () => {
  for (const style of ['rangoli', 'alpona', 'snowflake'] as const) {
    const art = buildSymmetricArt(6, 6, SAMPLE_PATH, style);
    for (const stroke of art.strokes) {
      assert.ok(Math.hypot(stroke.p1.x, stroke.p1.y) <= 1.01);
      assert.ok(Math.hypot(stroke.p2.x, stroke.p2.y) <= 1.01);
      assert.ok(Math.hypot(stroke.ctrl.x, stroke.ctrl.y) <= 1.01);
    }
    for (const node of art.nodes) {
      assert.ok(Math.hypot(node.pt.x, node.pt.y) <= 1.01);
    }
  }
});

test('preserves colored Christmas beam tints across red, green, and yellow', () => {
  const coloredSegments: BeamSegment[] = [
    { from: { col: 0, row: 1 }, to: { col: 2, row: 1 }, color: 'red' },
    { from: { col: 2, row: 1 }, to: { col: 2, row: 4 }, color: 'green' },
    { from: { col: 2, row: 4 }, to: { col: 4, row: 4 }, color: 'yellow' },
  ];

  const snowflake = buildSymmetricArt(5, 5, coloredSegments, 'snowflake');
  const uniqueColors = new Set(snowflake.strokes.map((s) => s.colorHex));
  assert.equal(uniqueColors.size, 3);
});

test('is deterministic and handles empty beam paths safely', () => {
  const first = buildSymmetricArt(5, 5, SAMPLE_PATH, 'rangoli');
  const second = buildSymmetricArt(5, 5, SAMPLE_PATH, 'rangoli');
  assert.deepEqual(first.strokes, second.strokes);

  const emptyArt = buildSymmetricArt(5, 5, [], 'alpona');
  assert.ok(emptyArt.strokes.length > 0);
  for (const stroke of emptyArt.strokes) {
    assert.ok(Number.isFinite(stroke.p1.x));
    assert.ok(Number.isFinite(stroke.p2.y));
  }
});

test('generates clean PNG download filenames', () => {
  assert.equal(
    getPostcardFilename('diwali-1', 'rangoli'),
    'utsav-diwali-1-rangoli-postcard.png',
  );
  assert.equal(
    getPostcardFilename('Christmas Final!', 'snowflake'),
    'utsav-christmas-final-snowflake-postcard.png',
  );
});
