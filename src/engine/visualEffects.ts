export type BurstParticleKind = 'diya-spark' | 'firework' | 'snow-crystal' | 'petal';

export interface BurstParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: BurstParticleKind;
  rotation: number;
  spin: number;
  gravity: number;
}

export interface CardTilt {
  rotateX: number;
  rotateY: number;
  glintX: number;
  glintY: number;
}

const DEFAULT_DIYA_COLORS = ['#FFF6D2', '#F8C156', '#FF9442', '#F4D58D'] as const;
const DEFAULT_PETAL_COLORS = ['#FFF3D6', '#F8A96B', '#EF6461', '#F4C95D'] as const;
const DEFAULT_SNOW_COLORS = ['#FFFFFF', '#DDF4FF', '#BAE6FD', '#E2F2FF'] as const;
const DEFAULT_FIREWORK_PALETTE = ['#F5C463', '#EA6D89', '#4CD1BD', '#FFF2BF'] as const;

export function createDiyaSparkBurst(
  x: number,
  y: number,
  count = 14,
  reducedMotion = false,
  colors: readonly string[] = DEFAULT_DIYA_COLORS,
): BurstParticle[] {
  if (reducedMotion || count <= 0) return [];
  const list: BurstParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
    const speed = 46 + Math.random() * 115;
    list.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 22,
      life: 0,
      maxLife: 0.45 + Math.random() * 0.4,
      size: 1.4 + Math.random() * 1.8,
      color: colors[i % colors.length],
      kind: 'diya-spark',
      rotation: angle,
      spin: 0,
      gravity: 110,
    });
  }
  return list;
}

export function createPetalBurst(
  x: number,
  y: number,
  count = 12,
  reducedMotion = false,
  colors: readonly string[] = DEFAULT_PETAL_COLORS,
): BurstParticle[] {
  if (reducedMotion || count <= 0) return [];
  const list: BurstParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 38 + Math.random() * 78;
    list.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 28,
      life: 0,
      maxLife: 0.6 + Math.random() * 0.45,
      size: 2.2 + Math.random() * 2.1,
      color: colors[i % colors.length],
      kind: 'petal',
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 6,
      gravity: 64,
    });
  }
  return list;
}

export function createSnowFlurryBurst(
  x: number,
  y: number,
  count = 14,
  reducedMotion = false,
  colors: readonly string[] = DEFAULT_SNOW_COLORS,
): BurstParticle[] {
  if (reducedMotion || count <= 0) return [];
  const list: BurstParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const speed = 32 + Math.random() * 76;
    list.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      life: 0,
      maxLife: 0.65 + Math.random() * 0.5,
      size: 2.6 + Math.random() * 2.4,
      color: colors[i % colors.length],
      kind: 'snow-crystal',
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 3.4,
      gravity: 34,
    });
  }
  return list;
}

export function createFireworkBurst(
  x: number,
  y: number,
  palette: readonly string[] = DEFAULT_FIREWORK_PALETTE,
  count = 32,
  reducedMotion = false,
): BurstParticle[] {
  if (reducedMotion || count <= 0) return [];
  const list: BurstParticle[] = [];
  const outerCount = Math.max(8, Math.round(count * 0.68));
  const innerCount = Math.max(0, count - outerCount);

  for (let i = 0; i < outerCount; i += 1) {
    const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.16;
    const speed = 110 + Math.random() * 75;
    list.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 16,
      life: 0,
      maxLife: 0.95 + Math.random() * 0.45,
      size: 1.8 + Math.random() * 1.6,
      color: palette[i % palette.length],
      kind: 'firework',
      rotation: angle,
      spin: 0,
      gravity: 78,
    });
  }

  for (let i = 0; i < innerCount; i += 1) {
    const angle = (Math.PI * 2 * i) / Math.max(1, innerCount) + 0.14;
    const speed = 46 + Math.random() * 44;
    list.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 8,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.3,
      size: 1.5 + Math.random() * 1.2,
      color: '#FFF9DF',
      kind: 'firework',
      rotation: angle,
      spin: 0,
      gravity: 62,
    });
  }

  return list;
}

export function stepBurstParticles(
  particles: BurstParticle[],
  dt: number,
  maxCount = 160,
  reducedMotion = false,
): BurstParticle[] {
  if (reducedMotion) {
    particles.length = 0;
    return particles;
  }

  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const drag = Math.pow(0.96, clampedDt * 60);

  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life += clampedDt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.prevX = p.x;
    p.prevY = p.y;
    p.vy += p.gravity * clampedDt;
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.rotation += p.spin * clampedDt;
  }

  if (particles.length > maxCount) {
    particles.splice(0, particles.length - maxCount);
  }
  return particles;
}

export function computeCardTilt(
  normX: number,
  normY: number,
  maxDeg = 7,
  reducedMotion = false,
): CardTilt {
  if (reducedMotion || !Number.isFinite(normX) || !Number.isFinite(normY)) {
    return { rotateX: 0, rotateY: 0, glintX: 50, glintY: 50 };
  }
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    rotateX: Number((-cy * maxDeg).toFixed(2)),
    rotateY: Number((cx * maxDeg).toFixed(2)),
    glintX: Number(((cx * 0.5 + 0.5) * 100).toFixed(1)),
    glintY: Number(((cy * 0.5 + 0.5) * 100).toFixed(1)),
  };
}
