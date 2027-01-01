/**
 * Normalized `[-1, 1]` parallax math driving layered festival backgrounds.
 * All motion offsets collapse to `{ x: 0, y: 0 }` when reduced motion is enabled.
 */
export interface ParallaxOffset {
  x: number;
  y: number;
}

export function clampParallax(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value > 1) return 1;
  if (value < -1) return -1;
  return value;
}

export function computeLayerShift(
  offset: ParallaxOffset,
  depth: number,
  maxPxX = 32,
  maxPxY = 12,
): ParallaxOffset {
  const safeDepth = Math.max(0, depth);
  if (safeDepth === 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: clampParallax(offset.x) * safeDepth * maxPxX || 0,
    y: clampParallax(offset.y) * safeDepth * maxPxY || 0,
  };
}

export function computeAmbientDrift(
  timeSeconds: number,
  reducedMotion: boolean,
): ParallaxOffset {
  if (reducedMotion || !Number.isFinite(timeSeconds)) {
    return { x: 0, y: 0 };
  }
  return {
    x: Math.sin(timeSeconds * 0.28) * 0.42 + Math.sin(timeSeconds * 0.13) * 0.16,
    y: Math.cos(timeSeconds * 0.22) * 0.22,
  };
}

export function blendParallax(
  pointer: ParallaxOffset,
  ambient: ParallaxOffset,
  pointerWeight: number,
  reducedMotion: boolean,
): ParallaxOffset {
  if (reducedMotion) {
    return { x: 0, y: 0 };
  }
  const w = Math.max(0, Math.min(1, pointerWeight));
  return {
    x: clampParallax(pointer.x * w + ambient.x * (1 - w * 0.5)),
    y: clampParallax(pointer.y * w + ambient.y * (1 - w * 0.5)),
  };
}
