/** Named tactile cues mapped to short vibration patterns (milliseconds). */
export type HapticCue = 'tap' | 'target' | 'victory' | 'locked' | 'reset';

export const HAPTIC_PATTERNS: Record<HapticCue, number | number[]> = {
  tap: 12,
  target: [16, 28, 22],
  victory: [22, 36, 28, 36, 44],
  locked: [18, 24, 18],
  reset: 28,
};

export interface VibrationNavigator {
  vibrate?: (pattern: number | number[]) => boolean;
}

/**
 * Triggers a device vibration pattern when enabled and supported.
 * Silently returns `false` on desktop browsers or if `navigator.vibrate` throws.
 */
export function triggerHaptic(
  cue: HapticCue,
  enabled: boolean,
  nav: VibrationNavigator | undefined =
    typeof navigator !== 'undefined' ? navigator : undefined,
): boolean {
  if (!enabled || !nav || typeof nav.vibrate !== 'function') {
    return false;
  }
  try {
    return Boolean(nav.vibrate(HAPTIC_PATTERNS[cue]));
  } catch {
    return false;
  }
}
