import type { LevelDefinition } from '../engine/types';

export const DHAK_CYCLE_SECONDS = 3.2;
export const DHAK_OPEN_SECONDS = 1.65;

export function levelHasGates(level: LevelDefinition): boolean {
  return level.tiles.some((tile) => tile.kind === 'gate');
}

/**
 * Returns the current dhak drum gate state from elapsed beat clock seconds.
 * Phase 0..0.515 is the resonant OPEN beat window; the remainder is CLOSED.
 */
export function getDhakBeatState(beatTimeSeconds: number): {
  gateOpen: boolean;
  phase: number;
  beatIndex: number;
} {
  const safe = Math.max(0, beatTimeSeconds);
  const beatIndex = Math.floor(safe / DHAK_CYCLE_SECONDS);
  const inCycle = safe - beatIndex * DHAK_CYCLE_SECONDS;
  const phase = inCycle / DHAK_CYCLE_SECONDS;
  return {
    gateOpen: inCycle < DHAK_OPEN_SECONDS,
    phase,
    beatIndex,
  };
}
