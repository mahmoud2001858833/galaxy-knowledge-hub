import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labSound } from '../../src/utils/labAudio.ts';

test('explicit sound muting is idempotent and remains compatible with toggling', () => {
  const original = labSound.getMuted();
  try {
    labSound.setMuted(true);
    labSound.setMuted(true);
    assert.equal(labSound.getMuted(), true);
    assert.equal(labSound.toggleMute(), false);
    labSound.setMuted(false);
    labSound.setMuted(false);
    assert.equal(labSound.getMuted(), false);
    assert.equal(labSound.toggleMute(), true);
  } finally {
    labSound.setMuted(original);
  }
});