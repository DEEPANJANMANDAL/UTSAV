import assert from 'node:assert/strict';
import test from 'node:test';
import {
  craftToolWithStars,
  consumeTool,
  DEFAULT_TOOL_INVENTORY,
  equipLanternSkin,
  getAvailableStars,
  getEquippedSkin,
  getToolInventory,
  getTotalEarnedStars,
  getUnlockedSkins,
  unlockLanternSkin,
} from './collectibles';
import { createEmptyProgress, recordLevelCompletion } from './storage';

test('new progress starts with classic-brass skin and 1 of each starter tool', () => {
  const state = createEmptyProgress();
  assert.deepEqual(getUnlockedSkins(state), ['classic-brass']);
  assert.equal(getEquippedSkin(state), 'classic-brass');
  assert.deepEqual(getToolInventory(state), DEFAULT_TOOL_INVENTORY);
  assert.equal(getAvailableStars(state), 0);
});

test('earning puzzle stars unlocks lantern skins without deducting total earned stars', () => {
  let state = createEmptyProgress();

  // Too poor at 0 stars to unlock Lotus Copper (3 stars)
  const denied = unlockLanternSkin(state, 'lotus-copper');
  assert.equal(denied.ok, false);
  assert.equal(getEquippedSkin(denied.progress), 'classic-brass');

  // Earn 3 stars on diwali-1 and 2 stars on diwali-2 = 5 earned stars
  state = recordLevelCompletion(state, 'diwali-1', 3, 1, 'diwali-2');
  state = recordLevelCompletion(state, 'diwali-2', 2, 3, 'diwali-3');
  assert.equal(getTotalEarnedStars(state), 5);
  assert.equal(getAvailableStars(state), 5);

  const unlocked = unlockLanternSkin(state, 'lotus-copper');
  assert.equal(unlocked.ok, true);
  state = unlocked.progress;

  assert.equal(getTotalEarnedStars(state), 5);
  assert.equal(getAvailableStars(state), 2);
  assert.ok(getUnlockedSkins(state).includes('lotus-copper'));
  assert.equal(getEquippedSkin(state), 'lotus-copper');

  // Re-equipping classic-brass works; equipping locked frost-prism fails
  const reEquip = equipLanternSkin(state, 'classic-brass');
  assert.equal(reEquip.ok, true);
  assert.equal(getEquippedSkin(reEquip.progress), 'classic-brass');

  const lockedEquip = equipLanternSkin(state, 'frost-prism');
  assert.equal(lockedEquip.ok, false);
});

test('crafting and consuming Spark Hint, Time Freeze, and Extra Undo uses stars cleanly', () => {
  let state = createEmptyProgress();
  state = recordLevelCompletion(state, 'diwali-1', 3, 1);

  // Spend 2 stars for Spark Hint, then 1 star for Extra Undo
  const craftSpark = craftToolWithStars(state, 'sparkHint');
  assert.equal(craftSpark.ok, true);
  state = craftSpark.progress;
  assert.equal(getAvailableStars(state), 1);
  assert.equal(getToolInventory(state).sparkHint, 2);

  // Cannot craft Time Freeze (costs 2) with 1 star left
  const craftFreezeDenied = craftToolWithStars(state, 'timeFreeze');
  assert.equal(craftFreezeDenied.ok, false);

  // Can craft Extra Undo (costs 1)
  const craftUndo = craftToolWithStars(state, 'extraUndo');
  assert.equal(craftUndo.ok, true);
  state = craftUndo.progress;
  assert.equal(getAvailableStars(state), 0);
  assert.equal(getToolInventory(state).extraUndo, 2);

  // Consuming decrements inventory and stops at 0
  const use1 = consumeTool(state, 'timeFreeze');
  assert.equal(use1.ok, true);
  assert.equal(getToolInventory(use1.progress).timeFreeze, 0);

  const use2 = consumeTool(use1.progress, 'timeFreeze');
  assert.equal(use2.ok, false);
});
