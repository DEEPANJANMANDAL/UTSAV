import type { WorldId } from '../styles/theme';
import type { BeamSegment, LightColor } from './types';

export type PostcardArtStyle = 'rangoli' | 'alpona' | 'snowflake';

export interface ArtPoint {
  x: number;
  y: number;
}

export interface SymmetricStroke {
  p1: ArtPoint;
  p2: ArtPoint;
  ctrl: ArtPoint;
  spurA?: ArtPoint;
  spurB?: ArtPoint;
  colorHex: string;
  glowHex: string;
  lightColor: LightColor;
  foldIndex: number;
  mirrored: boolean;
  weight: number;
}

export interface SymmetricNode {
  pt: ArtPoint;
  radius: number;
  colorHex: string;
  glowHex: string;
  kind: 'core' | 'bend' | 'petal';
}

export interface ArtStyleMeta {
  id: PostcardArtStyle;
  label: string;
  subtitle: string;
  folds: number;
  backgroundTop: string;
  backgroundBottom: string;
  medallionGlow: string;
  borderGold: string;
  borderMuted: string;
  textPrimary: string;
  textSecondary: string;
  ringColors: [string, string];
}

export interface SymmetricArtData {
  style: PostcardArtStyle;
  meta: ArtStyleMeta;
  folds: number;
  strokes: SymmetricStroke[];
  nodes: SymmetricNode[];
  radii: number[];
}

export const ART_STYLE_LIST: readonly PostcardArtStyle[] = [
  'rangoli',
  'alpona',
  'snowflake',
] as const;

const ART_STYLE_META: Record<PostcardArtStyle, ArtStyleMeta> = {
  rangoli: {
    id: 'rangoli',
    label: 'Rangoli',
    subtitle: 'Marigold & Diya Mandala',
    folds: 8,
    backgroundTop: '#16112B',
    backgroundBottom: '#2B101D',
    medallionGlow: 'rgba(245, 166, 35, 0.20)',
    borderGold: '#E3B25B',
    borderMuted: 'rgba(227, 178, 91, 0.35)',
    textPrimary: '#F6EEDC',
    textSecondary: '#D8C3A5',
    ringColors: ['rgba(245, 176, 65, 0.45)', 'rgba(218, 86, 114, 0.40)'],
  },
  alpona: {
    id: 'alpona',
    label: 'Alpona',
    subtitle: 'Rice-Flour Lotus Motif',
    folds: 8,
    backgroundTop: '#1B1115',
    backgroundBottom: '#331518',
    medallionGlow: 'rgba(255, 244, 224, 0.16)',
    borderGold: '#E3B25B',
    borderMuted: 'rgba(255, 243, 222, 0.35)',
    textPrimary: '#FFF7EA',
    textSecondary: '#E7C9AF',
    ringColors: ['rgba(255, 247, 234, 0.58)', 'rgba(228, 108, 90, 0.48)'],
  },
  snowflake: {
    id: 'snowflake',
    label: 'Snowflake',
    subtitle: 'Crystalline Winter Prism',
    folds: 6,
    backgroundTop: '#0B1A1B',
    backgroundBottom: '#173734',
    medallionGlow: 'rgba(148, 226, 255, 0.18)',
    borderGold: '#D7B978',
    borderMuted: 'rgba(176, 234, 255, 0.35)',
    textPrimary: '#F4F9F9',
    textSecondary: '#BBD6D8',
    ringColors: ['rgba(182, 236, 255, 0.48)', 'rgba(227, 178, 91, 0.34)'],
  },
};

export function getArtStyleMeta(style: PostcardArtStyle): ArtStyleMeta {
  return ART_STYLE_META[style];
}

export function getDefaultArtStyleForWorld(worldId: WorldId): PostcardArtStyle {
  if (worldId === 'durga-puja') return 'alpona';
  if (worldId === 'christmas') return 'snowflake';
  return 'rangoli';
}

export function getPostcardFilename(
  levelId: string,
  style: PostcardArtStyle,
): string {
  const safeId = levelId
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'stage';
  return `utsav-${safeId}-${style}-postcard.png`;
}

function clampUnit(value: number, limit = 0.94): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-limit, Math.min(limit, value));
}

function resolveColorPalette(
  style: PostcardArtStyle,
  lightColor: LightColor | undefined,
  segmentIndex: number,
): { colorHex: string; glowHex: string; resolvedLight: LightColor } {
  const resolvedLight: LightColor = lightColor ?? 'white';

  if (style === 'snowflake') {
    if (resolvedLight === 'red') {
      return { colorHex: '#FF6B7E', glowHex: 'rgba(255, 107, 126, 0.45)', resolvedLight };
    }
    if (resolvedLight === 'green') {
      return { colorHex: '#5FE39B', glowHex: 'rgba(95, 227, 155, 0.45)', resolvedLight };
    }
    if (resolvedLight === 'yellow') {
      return { colorHex: '#FFD86B', glowHex: 'rgba(255, 216, 107, 0.48)', resolvedLight };
    }
    return segmentIndex % 2 === 0
      ? { colorHex: '#EAF9FF', glowHex: 'rgba(155, 228, 255, 0.50)', resolvedLight }
      : { colorHex: '#A2E3FF', glowHex: 'rgba(130, 212, 255, 0.42)', resolvedLight };
  }

  if (style === 'alpona') {
    if (resolvedLight === 'red') {
      return { colorHex: '#F07167', glowHex: 'rgba(240, 113, 103, 0.36)', resolvedLight };
    }
    if (resolvedLight === 'yellow') {
      return { colorHex: '#F4C46A', glowHex: 'rgba(244, 196, 106, 0.40)', resolvedLight };
    }
    return segmentIndex % 3 === 1
      ? { colorHex: '#F2BF74', glowHex: 'rgba(242, 191, 116, 0.34)', resolvedLight }
      : { colorHex: '#FFF6E6', glowHex: 'rgba(255, 246, 230, 0.36)', resolvedLight };
  }

  // Rangoli palette: warm saffron, marigold, vermilion coral, gold
  if (resolvedLight === 'red') {
    return { colorHex: '#FF6E7F', glowHex: 'rgba(255, 110, 127, 0.42)', resolvedLight };
  }
  if (resolvedLight === 'green') {
    return { colorHex: '#6EE7A8', glowHex: 'rgba(110, 231, 168, 0.40)', resolvedLight };
  }
  if (resolvedLight === 'yellow') {
    return { colorHex: '#FFE066', glowHex: 'rgba(255, 224, 102, 0.50)', resolvedLight };
  }

  const cycle = [
    { colorHex: '#FFC857', glowHex: 'rgba(255, 200, 87, 0.46)' },
    { colorHex: '#FF8A5B', glowHex: 'rgba(255, 138, 91, 0.42)' },
    { colorHex: '#F7D488', glowHex: 'rgba(247, 212, 136, 0.44)' },
  ];
  const pick = cycle[segmentIndex % cycle.length];
  return { ...pick, resolvedLight };
}

function rotatePoint(pt: ArtPoint, angle: number): ArtPoint {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: pt.x * cos - pt.y * sin,
    y: pt.x * sin + pt.y * cos,
  };
}

function scaleToUnitDisk(pt: ArtPoint, maxRadius = 0.92): ArtPoint {
  const len = Math.hypot(pt.x, pt.y);
  if (len <= maxRadius || len === 0) return pt;
  const factor = maxRadius / len;
  return { x: pt.x * factor, y: pt.y * factor };
}

function normalizeGridSegments(
  cols: number,
  rows: number,
  segments: readonly BeamSegment[],
): { p1: ArtPoint; p2: ArtPoint; color?: LightColor; index: number }[] {
  const safeCols = Math.max(1, cols);
  const safeRows = Math.max(1, rows);
  const centerCol = (safeCols - 1) / 2;
  const centerRow = (safeRows - 1) / 2;
  const halfSpan = Math.max(1, Math.max(safeCols, safeRows) / 2);

  if (segments.length === 0) {
    // Graceful seed star ray if no segments are provided
    return [
      { p1: { x: 0, y: 0 }, p2: { x: 0.42, y: 0.14 }, color: 'white', index: 0 },
      { p1: { x: 0.42, y: 0.14 }, p2: { x: 0.78, y: 0.04 }, color: 'yellow', index: 1 },
    ];
  }

  return segments.map((seg, index) => {
    const rawP1 = {
      x: clampUnit(((seg.from.col - centerCol) / halfSpan) * 0.78),
      y: clampUnit(((seg.from.row - centerRow) / halfSpan) * 0.78),
    };
    const rawP2 = {
      x: clampUnit(((seg.to.col - centerCol) / halfSpan) * 0.78),
      y: clampUnit(((seg.to.row - centerRow) / halfSpan) * 0.78),
    };
    return {
      p1: scaleToUnitDisk(rawP1, 0.88),
      p2: scaleToUnitDisk(rawP2, 0.88),
      color: seg.color,
      index,
    };
  });
}

function computeControlPoint(
  p1: ArtPoint,
  p2: ArtPoint,
  style: PostcardArtStyle,
  index: number,
): ArtPoint {
  const midX = (p1.x + p2.x) * 0.5;
  const midY = (p1.y + p2.y) * 0.5;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    return { x: midX, y: midY };
  }

  // Perpendicular outward swirl/petal curve depending on style
  const nx = -dy / len;
  const ny = dx / len;
  const curveScale =
    style === 'alpona'
      ? 0.28 * (index % 2 === 0 ? 1 : -0.8)
      : style === 'rangoli'
        ? 0.18 * (index % 2 === 0 ? 1 : -1)
        : 0.0; // Snowflake uses razor-sharp crystalline facets

  return scaleToUnitDisk(
    {
      x: midX + nx * len * curveScale,
      y: midY + ny * len * curveScale,
    },
    0.94,
  );
}

/**
 * Pure deterministic geometry builder converting a solved puzzle's beam segments
 * into symmetric Rangoli, Alpona, or Snowflake art coordinates inside the unit disk.
 */
export function buildSymmetricArt(
  cols: number,
  rows: number,
  segments: readonly BeamSegment[],
  style: PostcardArtStyle,
): SymmetricArtData {
  const meta = getArtStyleMeta(style);
  const folds = meta.folds;
  const normalized = normalizeGridSegments(cols, rows, segments);

  const strokes: SymmetricStroke[] = [];
  const nodes: SymmetricNode[] = [];
  const radiiSet = new Set<number>();

  // Shift normalized board coordinates slightly into a harmonious radial wedge
  // so symmetric puzzles never collapse completely onto a single axis.
  const baseRotation =
    style === 'snowflake' ? Math.PI / 12 : Math.PI / (folds * 2);

  for (const seg of normalized) {
    const palette = resolveColorPalette(style, seg.color, seg.index);
    const rotP1 = rotatePoint(seg.p1, baseRotation);
    const rotP2 = rotatePoint(seg.p2, baseRotation);
    const baseCtrl = computeControlPoint(rotP1, rotP2, style, seg.index);

    const r1 = Math.hypot(rotP1.x, rotP1.y);
    const r2 = Math.hypot(rotP2.x, rotP2.y);
    if (r1 > 0.12) radiiSet.add(Number(r1.toFixed(2)));
    if (r2 > 0.12) radiiSet.add(Number(r2.toFixed(2)));

    // Compute optional crystal spurs for Snowflake style
    let baseSpurA: ArtPoint | undefined;
    let baseSpurB: ArtPoint | undefined;
    if (style === 'snowflake') {
      const segDx = rotP2.x - rotP1.x;
      const segDy = rotP2.y - rotP1.y;
      const segLen = Math.hypot(segDx, segDy);
      if (segLen > 0.08) {
        const spurOrigin = {
          x: rotP1.x + segDx * 0.62,
          y: rotP1.y + segDy * 0.62,
        };
        const spurBaseAngle = Math.atan2(segDy, segDx);
        const spurLen = Math.min(0.14, segLen * 0.36);
        baseSpurA = scaleToUnitDisk({
          x: spurOrigin.x + Math.cos(spurBaseAngle + Math.PI / 3) * spurLen,
          y: spurOrigin.y + Math.sin(spurBaseAngle + Math.PI / 3) * spurLen,
        });
        baseSpurB = scaleToUnitDisk({
          x: spurOrigin.x + Math.cos(spurBaseAngle - Math.PI / 3) * spurLen,
          y: spurOrigin.y + Math.sin(spurBaseAngle - Math.PI / 3) * spurLen,
        });
      }
    }

    for (let foldIndex = 0; foldIndex < folds; foldIndex += 1) {
      const theta = (Math.PI * 2 * foldIndex) / folds;

      for (const mirrored of [false, true]) {
        const mirrorSign = mirrored ? -1 : 1;
        const mP1 = { x: rotP1.x, y: rotP1.y * mirrorSign };
        const mP2 = { x: rotP2.x, y: rotP2.y * mirrorSign };
        const mCtrl = { x: baseCtrl.x, y: baseCtrl.y * mirrorSign };

        const p1 = rotatePoint(mP1, theta);
        const p2 = rotatePoint(mP2, theta);
        const ctrl = rotatePoint(mCtrl, theta);

        const spurA = baseSpurA
          ? rotatePoint({ x: baseSpurA.x, y: baseSpurA.y * mirrorSign }, theta)
          : undefined;
        const spurB = baseSpurB
          ? rotatePoint({ x: baseSpurB.x, y: baseSpurB.y * mirrorSign }, theta)
          : undefined;

        strokes.push({
          p1,
          p2,
          ctrl,
          spurA,
          spurB,
          colorHex: palette.colorHex,
          glowHex: palette.glowHex,
          lightColor: palette.resolvedLight,
          foldIndex,
          mirrored,
          weight: seg.index === 0 ? 1.15 : 1,
        });

        nodes.push({
          pt: p2,
          radius: style === 'snowflake' ? 0.015 : 0.018,
          colorHex: palette.colorHex,
          glowHex: palette.glowHex,
          kind: seg.index === normalized.length - 1 ? 'petal' : 'bend',
        });
      }
    }
  }

  // Always place a glowing jewel center node
  nodes.push({
    pt: { x: 0, y: 0 },
    radius: 0.032,
    colorHex: meta.borderGold,
    glowHex: meta.medallionGlow,
    kind: 'core',
  });

  const radii = Array.from(radiiSet)
    .sort((a, b) => a - b)
    .slice(0, 4);

  return {
    style,
    meta,
    folds,
    strokes,
    nodes,
    radii,
  };
}
