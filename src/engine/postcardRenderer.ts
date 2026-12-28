import type { WorldId } from '../styles/theme';
import {
  buildSymmetricArt,
  getPostcardFilename,
  type ArtStyleMeta,
  type PostcardArtStyle,
  type SymmetricArtData,
} from './postcardArt';
import type { BeamSegment } from './types';

export const POSTCARD_WIDTH = 900;
export const POSTCARD_HEIGHT = 1200;

export interface PostcardRenderOptions {
  worldId: WorldId;
  worldName: string;
  stageNumber: number;
  stageTitle: string;
  guideName: string;
  cols: number;
  rows: number;
  segments: readonly BeamSegment[];
  style: PostcardArtStyle;
  stars: number;
  moves: number;
  formattedTime: string;
}

export interface ExportedPostcardPng {
  blob: Blob | null;
  dataUrl: string;
  filename: string;
}

function drawCornerFiligree(
  ctx: CanvasRenderingContext2D,
  style: PostcardArtStyle,
  meta: ArtStyleMeta,
  inset: number,
) {
  const corners = [
    { x: inset, y: inset, sx: 1, sy: 1 },
    { x: POSTCARD_WIDTH - inset, y: inset, sx: -1, sy: 1 },
    { x: POSTCARD_WIDTH - inset, y: POSTCARD_HEIGHT - inset, sx: -1, sy: -1 },
    { x: inset, y: POSTCARD_HEIGHT - inset, sx: 1, sy: -1 },
  ];

  ctx.save();
  ctx.strokeStyle = meta.borderGold;
  ctx.fillStyle = meta.borderGold;
  ctx.lineWidth = 1.6;

  for (const c of corners) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.sx, c.sy);

    if (style === 'snowflake') {
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.lineTo(0, 0);
      ctx.lineTo(34, 0);
      ctx.moveTo(0, 18);
      ctx.lineTo(18, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(14, 14, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'alpona') {
      // Flowing chalk lotus curl
      ctx.beginPath();
      ctx.moveTo(0, 38);
      ctx.quadraticCurveTo(4, 6, 38, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, 12, 3.2, 0, Math.PI * 2);
      ctx.arc(24, 7, 1.8, 0, Math.PI * 2);
      ctx.arc(7, 24, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Rangoli bracket + petal dot
      ctx.beginPath();
      ctx.moveTo(0, 36);
      ctx.lineTo(0, 8);
      ctx.arcTo(0, 0, 8, 0, 8);
      ctx.lineTo(36, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, 13, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
}

function drawBackgroundTexture(
  ctx: CanvasRenderingContext2D,
  art: SymmetricArtData,
  cx: number,
  cy: number,
  radius: number,
) {
  const { meta, style } = art;
  const bg = ctx.createLinearGradient(0, 0, 0, POSTCARD_HEIGHT);
  bg.addColorStop(0, meta.backgroundTop);
  bg.addColorStop(1, meta.backgroundBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);

  // Soft radial light beneath the mandala medallion
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius * 1.18);
  halo.addColorStop(0, meta.medallionGlow);
  halo.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);

  // Deterministic subtle ambient specks (gold dust / chalk / frost)
  ctx.save();
  for (let i = 0; i < 64; i += 1) {
    const px = ((i * 197 + 43) % (POSTCARD_WIDTH - 80)) + 40;
    const py = ((i * 313 + 71) % (POSTCARD_HEIGHT - 80)) + 40;
    const dist = Math.hypot(px - cx, py - cy);
    if (dist < radius * 0.78) continue;
    const size = (i % 3) + 1;
    ctx.globalAlpha = 0.09 + (i % 4) * 0.035;
    ctx.fillStyle =
      style === 'snowflake'
        ? '#E6F9FF'
        : style === 'alpona'
          ? '#FFF5E3'
          : '#F7CE76';
    ctx.beginPath();
    ctx.arc(px, py, size * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMotifBackdrop(
  ctx: CanvasRenderingContext2D,
  art: SymmetricArtData,
  cx: number,
  cy: number,
  radius: number,
) {
  const { folds, meta, style, radii } = art;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle symmetry guide spokes
  ctx.strokeStyle = meta.borderMuted;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < folds * 2; i += 1) {
    const angle = (Math.PI * 2 * i) / (folds * 2);
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 28, Math.sin(angle) * 28);
    ctx.lineTo(Math.cos(angle) * radius * 0.96, Math.sin(angle) * radius * 0.96);
    ctx.stroke();
  }

  // Concentric motif rings derived from puzzle bend radii
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < radii.length; i += 1) {
    const r = radii[i] * radius;
    ctx.strokeStyle = meta.ringColors[i % 2];
    ctx.lineWidth = style === 'alpona' ? 2.1 : 1.4;

    if (style === 'snowflake') {
      // Hexagonal crystal frame ring
      ctx.beginPath();
      for (let v = 0; v <= 6; v += 1) {
        const a = (Math.PI * 2 * v) / 6 + Math.PI / 6;
        const vx = Math.cos(a) * r;
        const vy = Math.sin(a) * r;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Outer ornamental frame ring
  const outerR = radius * 0.96;
  ctx.globalAlpha = 0.85;
  if (style === 'rangoli') {
    // Scalloped lotus petals + marigold dot bead ring
    const petals = folds * 2;
    ctx.strokeStyle = meta.ringColors[0];
    ctx.lineWidth = 2;
    for (let i = 0; i < petals; i += 1) {
      const a0 = (Math.PI * 2 * i) / petals;
      const a1 = (Math.PI * 2 * (i + 1)) / petals;
      const aMid = (a0 + a1) * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * outerR * 0.92, Math.sin(a0) * outerR * 0.92);
      ctx.quadraticCurveTo(
        Math.cos(aMid) * outerR * 1.05,
        Math.sin(aMid) * outerR * 1.05,
        Math.cos(a1) * outerR * 0.92,
        Math.sin(a1) * outerR * 0.92,
      );
      ctx.stroke();
    }

    ctx.fillStyle = '#F7C96B';
    const dots = petals * 2;
    for (let d = 0; d < dots; d += 1) {
      const a = (Math.PI * 2 * d) / dots;
      ctx.beginPath();
      ctx.arc(
        Math.cos(a) * outerR * 1.03,
        Math.sin(a) * outerR * 1.03,
        d % 2 === 0 ? 3.2 : 1.9,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  } else if (style === 'alpona') {
    // Traditional Bengali double-bordered lotus scallops + rice-paste dots
    const petals = folds * 2;
    ctx.strokeStyle = 'rgba(255, 247, 234, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < petals; i += 1) {
      const a0 = (Math.PI * 2 * i) / petals;
      const a1 = (Math.PI * 2 * (i + 1)) / petals;
      const aMid = (a0 + a1) * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * outerR * 0.92, Math.sin(a0) * outerR * 0.92);
      ctx.quadraticCurveTo(
        Math.cos(aMid) * outerR * 1.06,
        Math.sin(aMid) * outerR * 1.06,
        Math.cos(a1) * outerR * 0.92,
        Math.sin(a1) * outerR * 0.92,
      );
      ctx.stroke();

      // Sindoor drop at each petal crown
      ctx.fillStyle = i % 2 === 0 ? '#E86A5A' : '#FFF7EA';
      ctx.beginPath();
      ctx.arc(
        Math.cos(aMid) * outerR * 1.03,
        Math.sin(aMid) * outerR * 1.03,
        3.6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  } else {
    // Snowflake delicate outer hex frame with prism ticks
    ctx.strokeStyle = 'rgba(176, 234, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let v = 0; v <= 6; v += 1) {
      const a = (Math.PI * 2 * v) / 6;
      const vx = Math.cos(a) * outerR;
      const vy = Math.sin(a) * outerR;
      if (v === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.stroke();

    for (let v = 0; v < 6; v += 1) {
      const a = (Math.PI * 2 * v) / 6;
      ctx.fillStyle = '#E5F8FF';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * outerR, Math.sin(a) * outerR, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawBeamSymmetricArt(
  ctx: CanvasRenderingContext2D,
  art: SymmetricArtData,
  cx: number,
  cy: number,
  radius: number,
) {
  const { strokes, nodes, style } = art;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Soft luminous halo under solved beams
  for (const s of strokes) {
    const x1 = s.p1.x * radius;
    const y1 = s.p1.y * radius;
    const x2 = s.p2.x * radius;
    const y2 = s.p2.y * radius;
    const cx1 = s.ctrl.x * radius;
    const cy1 = s.ctrl.y * radius;

    ctx.strokeStyle = s.glowHex;
    ctx.lineWidth = (style === 'alpona' ? 8.5 : 10) * s.weight;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx1, cy1, x2, y2);
    ctx.stroke();

    if (s.spurA && s.spurB) {
      const mx = x1 + (x2 - x1) * 0.62;
      const my = y1 + (y2 - y1) * 0.62;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(s.spurA.x * radius, s.spurA.y * radius);
      ctx.moveTo(mx, my);
      ctx.lineTo(s.spurB.x * radius, s.spurB.y * radius);
      ctx.stroke();
    }
  }

  // Pass 2: Crisp primary ink / light filament / rice-paste stroke
  for (const s of strokes) {
    const x1 = s.p1.x * radius;
    const y1 = s.p1.y * radius;
    const x2 = s.p2.x * radius;
    const y2 = s.p2.y * radius;
    const cx1 = s.ctrl.x * radius;
    const cy1 = s.ctrl.y * radius;

    ctx.strokeStyle = s.colorHex;
    ctx.lineWidth = (style === 'alpona' ? 3.8 : 3.2) * s.weight;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx1, cy1, x2, y2);
    ctx.stroke();

    // Inner bright core on light beams for crisp jewel sheen
    ctx.strokeStyle =
      style === 'alpona' ? 'rgba(255, 252, 245, 0.85)' : 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx1, cy1, x2, y2);
    ctx.stroke();

    if (s.spurA && s.spurB) {
      const mx = x1 + (x2 - x1) * 0.62;
      const my = y1 + (y2 - y1) * 0.62;
      ctx.strokeStyle = s.colorHex;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(s.spurA.x * radius, s.spurA.y * radius);
      ctx.moveTo(mx, my);
      ctx.lineTo(s.spurB.x * radius, s.spurB.y * radius);
      ctx.stroke();
    }
  }

  // Pass 3: Bend & petal jewel nodes
  for (const node of nodes) {
    const nx = node.pt.x * radius;
    const ny = node.pt.y * radius;
    const nr = node.radius * radius;

    ctx.fillStyle = node.glowHex;
    ctx.beginPath();
    ctx.arc(nx, ny, nr * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = node.colorHex;
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fill();

    if (node.kind === 'core') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(nx, ny, nr * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  filled: boolean,
  fillColor: string,
  strokeColor: string,
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * i) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function drawTypographyPlate(
  ctx: CanvasRenderingContext2D,
  art: SymmetricArtData,
  options: PostcardRenderOptions,
) {
  const { meta } = art;
  const { worldName, stageNumber, stageTitle, guideName, stars, moves, formattedTime } =
    options;

  ctx.save();
  ctx.textAlign = 'center';

  // Top Header Eyebrow
  ctx.fillStyle = meta.borderGold;
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${worldName.toUpperCase()}  ·  STAGE ${stageNumber}`,
    POSTCARD_WIDTH / 2,
    92,
  );

  ctx.fillStyle = meta.textSecondary;
  ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(meta.subtitle.toUpperCase(), POSTCARD_WIDTH / 2, 122);

  // Bottom Postcard Metadata Plate
  const plateTop = 900;

  // Hairline gold divider
  ctx.strokeStyle = meta.borderMuted;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(140, plateTop);
  ctx.lineTo(POSTCARD_WIDTH - 140, plateTop);
  ctx.stroke();

  // Stage Title in Cinzel
  ctx.fillStyle = meta.textPrimary;
  ctx.font = '600 44px "Cinzel", Georgia, serif';
  ctx.fillText(stageTitle, POSTCARD_WIDTH / 2, plateTop + 62);

  // Star Rating Row
  const starY = plateTop + 104;
  const starSpacing = 36;
  for (let i = 0; i < 3; i += 1) {
    drawStar(
      ctx,
      POSTCARD_WIDTH / 2 + (i - 1) * starSpacing,
      starY,
      12,
      5.2,
      i < stars,
      meta.borderGold,
      i < stars ? meta.borderGold : meta.borderMuted,
    );
  }

  // Moves & Time summary
  const moveLabel = moves === 1 ? '1 MOVE' : `${moves} MOVES`;
  ctx.fillStyle = meta.textSecondary;
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${stars} OF 3 STARS  ·  ${moveLabel}  ·  ${formattedTime}`,
    POSTCARD_WIDTH / 2,
    plateTop + 148,
  );

  // Footer signature row
  ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = meta.borderGold;
  ctx.textAlign = 'left';
  ctx.fillText(`GUIDED BY ${guideName.toUpperCase()}`, 100, POSTCARD_HEIGHT - 68);

  ctx.textAlign = 'right';
  ctx.fillText('UTSAV · PATH OF LIGHT', POSTCARD_WIDTH - 100, POSTCARD_HEIGHT - 68);

  ctx.restore();
}

export function renderPostcardCanvas(
  canvas: HTMLCanvasElement,
  options: PostcardRenderOptions,
): SymmetricArtData {
  canvas.width = POSTCARD_WIDTH;
  canvas.height = POSTCARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  const art = buildSymmetricArt(
    options.cols,
    options.rows,
    options.segments,
    options.style,
  );

  if (!ctx) return art;

  const cx = POSTCARD_WIDTH / 2;
  const cy = 510;
  const radius = 318;

  drawBackgroundTexture(ctx, art, cx, cy, radius);

  // Double postcard border
  ctx.save();
  ctx.strokeStyle = art.meta.borderGold;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, POSTCARD_WIDTH - 72, POSTCARD_HEIGHT - 72);

  ctx.strokeStyle = art.meta.borderMuted;
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, POSTCARD_WIDTH - 96, POSTCARD_HEIGHT - 96);
  ctx.restore();

  drawCornerFiligree(ctx, options.style, art.meta, 48);
  drawMotifBackdrop(ctx, art, cx, cy, radius);
  drawBeamSymmetricArt(ctx, art, cx, cy, radius);
  drawTypographyPlate(ctx, art, options);

  return art;
}

export function exportPostcardPng(
  levelId: string,
  options: PostcardRenderOptions,
): ExportedPostcardPng {
  const filename = getPostcardFilename(levelId, options.style);
  const offscreen = document.createElement('canvas');
  renderPostcardCanvas(offscreen, options);

  const dataUrl = offscreen.toDataURL('image/png');
  let blob: Blob | null = null;
  try {
    const base64 = dataUrl.split(',')[1] ?? '';
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    blob = new Blob([bytes], { type: 'image/png' });
  } catch {
    blob = null;
  }

  return { blob, dataUrl, filename };
}
