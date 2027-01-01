import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampVolume,
  computeEffectiveGain,
  DEFAULT_VOLUME_SETTINGS,
  getMusicUrlForWorld,
  getSfxUrl,
  getWorldMusicArrangement,
  getWorldSynthScale,
  type AudioSfxId,
} from './audioConfig';

test('music and sfx URLs resolve cleanly under /audio/', () => {
  assert.equal(getMusicUrlForWorld('diwali'), '/audio/music-diwali.mp3');
  assert.equal(getMusicUrlForWorld('durga-puja'), '/audio/music-durga-puja.mp3');
  assert.equal(getMusicUrlForWorld('christmas'), '/audio/music-christmas.mp3');

  const sfxIds: AudioSfxId[] = ['tap', 'beam', 'target', 'victory', 'mirror', 'dhak', 'finale'];
  for (const id of sfxIds) {
    const url = getSfxUrl(id);
    assert.ok(url.startsWith('/audio/sfx-') && url.endsWith('.mp3'), `unexpected path ${url}`);
  }
});

test('clampVolume and computeEffectiveGain handle bounds and mute state cleanly', () => {
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume(Number.NaN), 0);
  assert.equal(clampVolume(0.65), 0.65);

  assert.equal(computeEffectiveGain(true, 0.9, 0.8), 0);
  assert.equal(computeEffectiveGain(false, 0.9, 0.8, false), 0);
  assert.ok(Math.abs(computeEffectiveGain(false, 0.5, 0.8, true) - 0.4) < 1e-6);
  assert.ok(
    computeEffectiveGain(
      DEFAULT_VOLUME_SETTINGS.muted,
      DEFAULT_VOLUME_SETTINGS.masterVolume,
      DEFAULT_VOLUME_SETTINGS.musicVolume,
      DEFAULT_VOLUME_SETTINGS.musicEnabled,
    ) > 0,
  );
});

test('each world provides a distinct Web Audio synth scale fallback', () => {
  const diwali = getWorldSynthScale('diwali');
  const puja = getWorldSynthScale('durga-puja');
  const xmas = getWorldSynthScale('christmas');
  assert.notEqual(diwali.droneHz, puja.droneHz);
  assert.notEqual(puja.droneHz, xmas.droneHz);
  assert.equal(puja.accentPulse, true);
  assert.ok(diwali.notesHz.length >= 5);
  assert.ok(puja.notesHz.length >= 5);
  assert.ok(xmas.notesHz.length >= 5);
});

test('each festival has a distinct musical arrangement with unique instrument, percussion, and melody', () => {
  const diwali = getWorldMusicArrangement('diwali');
  const puja = getWorldMusicArrangement('durga-puja');
  const xmas = getWorldMusicArrangement('christmas');

  assert.equal(diwali.instrument, 'sitar');
  assert.equal(diwali.percussion, 'tabla');
  assert.equal(puja.instrument, 'shehnai');
  assert.equal(puja.percussion, 'dhak');
  assert.equal(xmas.instrument, 'celesta');
  assert.equal(xmas.percussion, 'sleighbell');

  assert.notDeepEqual(
    diwali.steps.map((s) => s.freqHz),
    puja.steps.map((s) => s.freqHz),
  );
  assert.notDeepEqual(
    puja.steps.map((s) => s.freqHz),
    xmas.steps.map((s) => s.freqHz),
  );
  assert.ok(diwali.steps.length >= 24);
  assert.ok(puja.steps.length >= 24);
  assert.ok(xmas.steps.length >= 24);
});
