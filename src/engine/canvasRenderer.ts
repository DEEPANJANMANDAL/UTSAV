import type { WorldTheme } from '../styles/theme';
import { getLanternSkinDef } from './collectibles';
import { tileKey } from './lightPath';
import type { ParallaxOffset } from './parallax';
import {
  drawDiwaliRooftopsParallax,
  drawKolkataPandalParallax,
  drawSnowyVillageParallax,
} from './parallaxScenes';
import type {
  Direction,
  GridCoord,
  LanternSkinId,
  LightColor,
  TileConfig,
  TraceResult,
} from './types';
import type { BurstParticle } from './visualEffects';

export interface BoardLayout {
  originX: number;
  originY: number;
  tileSize: number;
  width: number;
  height: number;
  cols: number;
  rows: number;
}

export interface CanvasBoardState {
  cols: number;
  rows: number;
  tiles: readonly TileConfig[];
  trace: TraceResult;
  completed: boolean;
  hintCoord?: GridCoord | null;
  gateOpen?: boolean;
  beatPhase?: number;
  isSandhiFinale?: boolean;
  sandhiProgress?: number;
  isTreeStarFinale?: boolean;
  treeStarProgress?: number;
  lanternSkin?: LanternSkinId;
  stageNumber?: number;
  colorBlindSymbols?: boolean;
}

function getLightPalette(
  color: LightColor | undefined,
  theme: WorldTheme,
): { core: string; glow: string; solid: string; dark: string } {
  switch (color) {
    case 'red':
      return {
        core: '#FFE4E6',
        glow: 'rgba(255, 78, 92, 0.78)',
        solid: '#FF5A63',
        dark: '#6E1D24',
      };
    case 'green':
      return {
        core: '#DCFCE7',
        glow: 'rgba(52, 211, 153, 0.78)',
        solid: '#34D399',
        dark: '#144D38',
      };
    case 'yellow':
      return {
        core: '#FEFCE8',
        glow: 'rgba(250, 204, 21, 0.85)',
        solid: '#FACC15',
        dark: '#6B5312',
      };
    default:
      return {
        core: theme.beamCore,
        glow: theme.beamGlow,
        solid: theme.receiverLitColor,
        dark: theme.receiverColor,
      };
  }
}

function drawColorGlyph(
  ctx: CanvasRenderingContext2D,
  color: LightColor | undefined,
  radius: number,
  strokeStyle: string,
  highContrast = false,
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.fillStyle = strokeStyle;
  ctx.lineWidth = highContrast ? 2.3 : 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = radius * 0.45;
  if (color === 'red') {
    // Crisp ruby diamond emblem (non-hue-only cue)
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.85, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.85, 0);
    ctx.closePath();
    if (highContrast) {
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  } else if (color === 'green') {
    // Evergreen triangle emblem (clearly distinct from diamond & star)
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(r * 0.9, r * 0.82);
    ctx.lineTo(-r * 0.9, r * 0.82);
    ctx.closePath();
    if (highContrast) {
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  } else if (color === 'yellow') {
    // Golden 4-point sparkle
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.12);
    ctx.lineTo(r * 0.34, -r * 0.34);
    ctx.lineTo(r * 1.12, 0);
    ctx.lineTo(r * 0.34, r * 0.34);
    ctx.lineTo(0, r * 1.12);
    ctx.lineTo(-r * 0.34, r * 0.34);
    ctx.lineTo(-r * 1.12, 0);
    ctx.lineTo(-r * 0.34, -r * 0.34);
    ctx.closePath();
    if (highContrast) {
      ctx.globalAlpha = 0.32;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  } else if (color === 'white' && highContrast) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  points = 5,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  colorIndex: number;
}

const PARTICLE_COUNT = 48;

export function createParticlePool(width: number, height: number): AmbientParticle[] {
  const pool: AmbientParticle[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    pool.push({
      x: Math.random() * Math.max(width, 320),
      y: Math.random() * Math.max(height, 480),
      vx: (Math.random() - 0.5) * 14,
      vy: 10 + Math.random() * 20,
      radius: 1.2 + Math.random() * 2.4,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      colorIndex: i % 4,
    });
  }
  return pool;
}

export function computeBoardLayout(
  viewWidth: number,
  viewHeight: number,
  cols: number,
  rows: number,
): BoardLayout {
  const isCompact = viewWidth < 640;
  const isDense = cols >= 7 || rows >= 7;
  const sideMargin = isCompact ? (isDense ? 10 : 18) : isDense ? 28 : 44;
  const topReserve = isCompact ? (isDense ? 104 : 118) : isDense ? 114 : 126;
  const bottomReserve = isCompact ? (isDense ? 112 : 122) : isDense ? 104 : 114;

  const availW = Math.max(200, viewWidth - sideMargin * 2);
  const availH = Math.max(200, viewHeight - topReserve - bottomReserve);

  const rawTile = Math.floor(Math.min(availW / cols, availH / rows));
  const maxTile =
    cols >= 9 || rows >= 9 ? 58 : cols >= 7 || rows >= 7 ? 68 : 82;
  const tileSize = Math.max(26, Math.min(rawTile, maxTile));
  const width = tileSize * cols;
  const height = tileSize * rows;
  const originX = Math.floor((viewWidth - width) / 2);
  const originY = Math.floor(topReserve + (availH - height) / 2);

  return { originX, originY, tileSize, width, height, cols, rows };
}

export function hitTestBoardTile(
  layout: BoardLayout,
  localX: number,
  localY: number,
): GridCoord | null {
  const col = Math.floor((localX - layout.originX) / layout.tileSize);
  const row = Math.floor((localY - layout.originY) / layout.tileSize);
  if (col < 0 || col >= layout.cols || row < 0 || row >= layout.rows) {
    return null;
  }
  return { col, row };
}

export function updateAmbientParticles(
  pool: AmbientParticle[],
  dt: number,
  width: number,
  height: number,
  style: WorldTheme['particleStyle'],
  reducedMotion: boolean,
): void {
  if (reducedMotion) return;

  for (let i = 0; i < pool.length; i += 1) {
    const p = pool[i];
    p.phase += dt * 1.4;

    if (style === 'embers') {
      p.y -= p.vy * 0.9 * dt;
      p.x += (Math.sin(p.phase) * 12 + p.vx * 0.35) * dt;
      if (p.y < -12) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
    } else if (style === 'petals') {
      p.y += p.vy * 0.7 * dt;
      p.x += (Math.cos(p.phase) * 18 + 6) * dt;
      if (p.y > height + 12) {
        p.y = -10;
        p.x = Math.random() * width;
      }
    } else {
      p.y += p.vy * 0.85 * dt;
      p.x += Math.sin(p.phase * 0.8) * 14 * dt;
      if (p.y > height + 12) {
        p.y = -10;
        p.x = Math.random() * width;
      }
    }

    if (p.x < -16) p.x = width + 12;
    if (p.x > width + 16) p.x = -12;
  }
}

function drawWorldMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  theme: WorldTheme,
  time: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.035);
  ctx.strokeStyle = theme.motifStroke;
  ctx.lineWidth = 1.25;

  const petals = theme.motifStyle === 'snowflake' ? 8 : 12;

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2);
  ctx.stroke();

  if (theme.motifStyle === 'mandala') {
    for (let i = 0; i < petals; i += 1) {
      const angle = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.25);
      ctx.quadraticCurveTo(radius * 0.14, -radius * 0.56, 0, -radius * 0.96);
      ctx.quadraticCurveTo(-radius * 0.14, -radius * 0.56, 0, -radius * 0.25);
      ctx.stroke();
      ctx.restore();
    }
  } else if (theme.motifStyle === 'alpona') {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < petals; i += 1) {
      const angle = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.arc(0, -radius * 0.74, radius * 0.13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.87);
      ctx.lineTo(0, -radius * 1.06);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    for (let i = 0; i < petals; i += 1) {
      const angle = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -radius * 1.02);
      ctx.moveTo(0, -radius * 0.55);
      ctx.lineTo(radius * 0.14, -radius * 0.7);
      ctx.moveTo(0, -radius * 0.55);
      ctx.lineTo(-radius * 0.14, -radius * 0.7);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawDirectionAngle(direction: Direction): number {
  switch (direction) {
    case 'right':
      return 0;
    case 'down':
      return Math.PI / 2;
    case 'left':
      return Math.PI;
    case 'up':
      return -Math.PI / 2;
  }
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  layout: BoardLayout,
  board: CanvasBoardState,
  theme: WorldTheme,
  time: number,
  pulseAlpha: number,
): void {
  const { originX, originY, tileSize, width, height, cols, rows } = layout;

  // Board outer backing frame
  ctx.save();
  ctx.fillStyle = theme.tileBg;
  ctx.strokeStyle = board.completed ? theme.accent : theme.surfaceBorderStrong;
  ctx.lineWidth = board.completed ? 2.2 : 1.5;
  const pad = 8;
  const r = 16;
  ctx.beginPath();
  ctx.roundRect(originX - pad, originY - pad, width + pad * 2, height + pad * 2, r);
  ctx.fill();
  ctx.stroke();

  // Inner grid tiles
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = 1;
  for (let c = 0; c <= cols; c += 1) {
    const x = originX + c * tileSize;
    ctx.beginPath();
    ctx.moveTo(x, originY);
    ctx.lineTo(x, originY + height);
    ctx.stroke();
  }
  for (let row = 0; row <= rows; row += 1) {
    const y = originY + row * tileSize;
    ctx.beginPath();
    ctx.moveTo(originX, y);
    ctx.lineTo(originX + width, y);
    ctx.stroke();
  }

  // Subtle corner dot accents inside grid intersections
  ctx.fillStyle = theme.gridLine;
  for (let row = 1; row < rows; row += 1) {
    for (let c = 1; c < cols; c += 1) {
      ctx.beginPath();
      ctx.arc(originX + c * tileSize, originY + row * tileSize, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Light beam path clipped cleanly to the inner grid bounds
  if (board.trace.segments.length > 0) {
    const pulse = 0.85 + Math.sin(time * 3.8) * 0.15;

    ctx.save();
    ctx.beginPath();
    ctx.rect(originX, originY, width, height);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Render each beam segment in its true light colour (grouped cleanly per segment)
    const outerWidth = Math.max(10, tileSize * 0.22) * pulse;
    const coreWidth = Math.max(2.6, tileSize * 0.055);
    for (const seg of board.trace.segments) {
      const pal = getLightPalette(seg.color, theme);
      const fx = originX + (seg.from.col + 0.5) * tileSize;
      const fy = originY + (seg.from.row + 0.5) * tileSize;
      const tx = originX + (seg.to.col + 0.5) * tileSize;
      const ty = originY + (seg.to.row + 0.5) * tileSize;

      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = outerWidth;
      ctx.globalAlpha = (seg.color && seg.color !== 'white' ? 0.42 : 0.34) * pulseAlpha;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.globalAlpha = 0.96;
      ctx.strokeStyle = pal.core;
      ctx.lineWidth = coreWidth;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Colour-blind symbol badges stamped along coloured beams
      if (board.colorBlindSymbols && seg.color && seg.color !== 'white') {
        const dx = tx - fx;
        const dy = ty - fy;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.floor(dist / Math.max(38, tileSize * 1.1)));
        const badgeR = Math.max(6.5, tileSize * 0.12);
        for (let s = 1; s <= steps; s += 1) {
          const t = s / (steps + 1);
          const bx = fx + dx * t;
          const by = fy + dy * t;
          ctx.save();
          ctx.translate(bx, by);
          ctx.fillStyle = 'rgba(10, 8, 24, 0.86)';
          ctx.strokeStyle = pal.solid;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, badgeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawColorGlyph(ctx, seg.color, badgeR * 1.42, '#FFFFFF', true);
          ctx.restore();
        }
      }
    }

    // Golden mixing burst wherever red and green beams overlap
    for (const mc of board.trace.mixedCoords) {
      const mx = originX + (mc.col + 0.5) * tileSize;
      const my = originY + (mc.row + 0.5) * tileSize;
      const mixR = tileSize * 0.36 * pulse;
      const grad = ctx.createRadialGradient(mx, my, 2, mx, my, mixR);
      grad.addColorStop(0, '#FEFCE8');
      grad.addColorStop(0.45, 'rgba(250, 204, 21, 0.75)');
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, mixR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle impact flare where the beam stops on a wall or closed dhak gate
    for (const seg of board.trace.segments) {
      if (!seg.hitWall && !seg.hitGate) continue;
      const pal = getLightPalette(seg.color, theme);
      const tx = originX + (seg.to.col + 0.5) * tileSize;
      const ty = originY + (seg.to.row + 0.5) * tileSize;
      ctx.fillStyle = seg.hitGate ? theme.accent : pal.core;
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(3.8, tileSize * 0.1) * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Render tiles (walls, gates, ornaments, emitters, mirrors, receivers)
  const litSet = new Set(board.trace.litReceivers);
  const wrongColorSet = new Set(board.trace.wrongColorReceivers);
  const gateIsOpen = board.gateOpen ?? true;
  const beatPhase = board.beatPhase ?? 0;
  const activeSkinId = board.lanternSkin ?? 'classic-brass';
  const skinDef = getLanternSkinDef(activeSkinId);
  const showColorBlindSymbols = Boolean(board.colorBlindSymbols);

  for (const tile of board.tiles) {
    const cx = originX + (tile.col + 0.5) * tileSize;
    const cy = originY + (tile.row + 0.5) * tileSize;

    if (tile.kind === 'gate') {
      const inset = 4;
      const size = tileSize - inset * 2;
      const gx = originX + tile.col * tileSize + inset;
      const gy = originY + tile.row * tileSize + inset;
      const beatPulse = Math.max(0, 1 - beatPhase * 2.8);

      ctx.save();
      // Pandal threshold arch outline
      ctx.strokeStyle = gateIsOpen ? theme.secondaryAccent : theme.accent;
      ctx.lineWidth = gateIsOpen ? 1.8 : 2;
      ctx.fillStyle = gateIsOpen
        ? 'rgba(240, 199, 110, 0.12)'
        : 'rgba(130, 32, 42, 0.36)';
      ctx.beginPath();
      ctx.roundRect(gx, gy, size, size, 8);
      ctx.fill();
      ctx.stroke();

      // Resonant dhak beat ring expanding lightly when gate opens
      if (gateIsOpen && beatPulse > 0.05) {
        ctx.strokeStyle = theme.secondaryAccent;
        ctx.globalAlpha = beatPulse * 0.55;
        ctx.lineWidth = 2;
        const expand = (1 - beatPulse) * 8;
        ctx.beginPath();
        ctx.roundRect(
          gx - expand,
          gy - expand,
          size + expand * 2,
          size + expand * 2,
          10,
        );
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (gateIsOpen) {
        // Twin pandal doors parted open on the sides
        const leafW = Math.max(4, size * 0.16);
        ctx.fillStyle = theme.secondaryAccent;
        ctx.fillRect(gx + 3, gy + 5, leafW, size - 10);
        ctx.fillRect(gx + size - 3 - leafW, gy + 5, leafW, size - 10);
      } else {
        // Closed crimson & brass lattice bars blocking the beam
        const barCount = 3;
        ctx.strokeStyle = theme.secondaryAccent;
        ctx.lineWidth = 2.6;
        for (let b = 1; b <= barCount; b += 1) {
          const bx = gx + (size / (barCount + 1)) * b;
          ctx.beginPath();
          ctx.moveTo(bx, gy + 4);
          ctx.lineTo(bx, gy + size - 4);
          ctx.stroke();
        }
        // Horizontal brass cross-bar
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx + 5, cy);
        ctx.lineTo(gx + size - 5, cy);
        ctx.stroke();
      }
      ctx.restore();
    } else if (tile.kind === 'wall') {
      const inset = 4;
      const size = tileSize - inset * 2;
      const wx = originX + tile.col * tileSize + inset;
      const wy = originY + tile.row * tileSize + inset;

      // Solid carved stone block
      ctx.fillStyle = theme.surfaceElevated;
      ctx.strokeStyle = theme.surfaceBorderStrong;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(wx, wy, size, size, 8);
      ctx.fill();
      ctx.stroke();

      // Inner bevel hatch suggesting architectural weight
      const inner = Math.max(6, size * 0.22);
      ctx.fillStyle = theme.bgDeep;
      ctx.beginPath();
      ctx.roundRect(wx + inner, wy + inner, size - inner * 2, size - inner * 2, 4);
      ctx.fill();
      ctx.strokeStyle = theme.surfaceBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (tile.kind === 'ornament') {
      // Translucent stained-glass Christmas ornament that tints passing beams
      const pal = getLightPalette(tile.color, theme);
      const r = tileSize * 0.27;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, tileSize * 0.48);
      glow.addColorStop(0, pal.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);

      // Tiny crystal prism sheen + outer double glass rim (distinct from target baubles)
      ctx.strokeStyle = pal.core;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Tiny brass ornament cap + ring at top
      ctx.fillStyle = '#D4A14B';
      ctx.fillRect(-4, -r - 2.5, 8, 4);

      // Luminous stained-glass sphere body
      ctx.fillStyle = pal.solid;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = pal.core;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner symbol marker (high-contrast badge when Colour-blind symbols is enabled)
      if (showColorBlindSymbols) {
        ctx.fillStyle = 'rgba(10, 8, 24, 0.84)';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
        ctx.fill();
        drawColorGlyph(ctx, tile.color, r * 1.24, '#FFFFFF', true);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.45;
        drawColorGlyph(ctx, tile.color, r * 1.05, pal.core, false);
        ctx.restore();
      }

      // Glass specular highlight crescent
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.25, r * 0.13, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else if (tile.kind === 'emitter') {
      const angle = drawDirectionAngle(tile.direction ?? 'right');
      const flicker = 0.92 + Math.sin(time * 7.2) * 0.08;
      const isCustomSkin = activeSkinId !== 'classic-brass';
      const glow = ctx.createRadialGradient(
        cx,
        cy,
        2,
        cx,
        cy,
        tileSize * 0.56 * flicker,
      );
      glow.addColorStop(0, isCustomSkin ? skinDef.flameCore : theme.beamCore);
      glow.addColorStop(0.38, isCustomSkin ? skinDef.glowColor : theme.emitterColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.56 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      const housingFill =
        activeSkinId === 'classic-brass'
          ? theme.id === 'christmas'
            ? theme.accent
            : theme.secondaryAccent
          : skinDef.bodyColor;
      const housingRim =
        activeSkinId === 'classic-brass' ? theme.beamCore : skinDef.rimColor;

      if (activeSkinId === 'lotus-copper') {
        // 6 sculpted copper lotus petals framing the lantern emitter
        ctx.fillStyle = skinDef.bodyColor;
        ctx.strokeStyle = skinDef.rimColor;
        ctx.lineWidth = 1.2;
        for (let p = 0; p < 6; p += 1) {
          const pa = (Math.PI * 2 * p) / 6;
          ctx.save();
          ctx.rotate(pa);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(tileSize * 0.24, -tileSize * 0.14, tileSize * 0.34, 0);
          ctx.quadraticCurveTo(tileSize * 0.24, tileSize * 0.14, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      } else if (activeSkinId === 'pandal-crimson') {
        // Octagonal pandal brass-trimmed vermilion cage
        const cr = tileSize * 0.29;
        ctx.fillStyle = skinDef.bodyColor;
        ctx.strokeStyle = skinDef.rimColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let v = 0; v < 8; v += 1) {
          const va = (Math.PI * 2 * v) / 8 + Math.PI / 8;
          const vx = Math.cos(va) * cr;
          const vy = Math.sin(va) * cr;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (activeSkinId === 'frost-prism') {
        // Faceted hexagonal arctic glass prism housing
        const cr = tileSize * 0.3;
        ctx.fillStyle = skinDef.bodyColor;
        ctx.strokeStyle = skinDef.rimColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let v = 0; v < 6; v += 1) {
          const va = (Math.PI * 2 * v) / 6;
          const vx = Math.cos(va) * cr;
          const vy = Math.sin(va) * cr;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Classic brass round housing
        ctx.fillStyle = housingFill;
        ctx.strokeStyle = housingRim;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, tileSize * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Teardrop flame pointing along beam direction
      const fLen = tileSize * 0.22 * flicker;
      ctx.fillStyle = isCustomSkin ? skinDef.flameCore : theme.beamCore;
      ctx.beginPath();
      ctx.moveTo(tileSize * 0.3, 0);
      ctx.quadraticCurveTo(0, -tileSize * 0.14, -fLen * 0.6, 0);
      ctx.quadraticCurveTo(0, tileSize * 0.14, tileSize * 0.3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (tile.kind === 'receiver') {
      const rKey = tileKey(tile.col, tile.row);
      const isLit = litSet.has(rKey);
      const isWrongColor = wrongColorSet.has(rKey);
      const pal = getLightPalette(tile.color, theme);

      if (isLit) {
        const haloRadius = tile.isTreeStar ? tileSize * 0.86 : tileSize * 0.65;
        const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, haloRadius);
        halo.addColorStop(0, pal.core);
        halo.addColorStop(0.45, tile.color ? pal.glow : theme.receiverLitColor);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, cy);

      if (tile.isTreeStar) {
        // Grand Christmas Tree Star receptacle (requires red + green = yellow)
        const pulse = isLit ? 1 + Math.sin(time * 6) * 0.08 : 1;
        const outerR = tileSize * 0.34 * pulse;
        const innerR = outerR * 0.44;
        ctx.fillStyle = isLit ? '#FACC15' : 'rgba(107, 83, 18, 0.45)';
        ctx.strokeStyle = isLit ? '#FEFCE8' : '#FACC15';
        ctx.lineWidth = isLit ? 2.4 : 1.9;
        drawStarPolygon(ctx, outerR, innerR, 5);
        ctx.fill();
        ctx.stroke();

        // Crisp inner diamond highlight (or colour-blind 4-point star cue)
        if (showColorBlindSymbols) {
          ctx.fillStyle = 'rgba(10, 8, 24, 0.82)';
          ctx.beginPath();
          ctx.arc(0, 0, outerR * 0.56, 0, Math.PI * 2);
          ctx.fill();
          drawColorGlyph(ctx, tile.color ?? 'yellow', outerR * 1.08, '#FFFFFF', true);
        } else {
          ctx.fillStyle = isLit ? '#FFFFFF' : 'rgba(254, 252, 232, 0.4)';
          drawStarPolygon(ctx, outerR * 0.42, innerR * 0.38, 4);
          ctx.fill();
        }
      } else if (theme.id === 'diwali' || theme.id === 'durga-puja') {
        // Traditional clay diya / collectible lantern bowl
        const r = tileSize * 0.28;
        const customBody =
          activeSkinId !== 'classic-brass'
            ? skinDef.bodyColor
            : theme.id === 'durga-puja'
              ? '#D4A14B'
              : '#D97736';
        const customRim =
          activeSkinId !== 'classic-brass' ? skinDef.rimColor : '#F8D486';

        ctx.fillStyle = isLit ? customBody : theme.receiverColor;
        ctx.strokeStyle = isLit
          ? customRim
          : activeSkinId !== 'classic-brass'
            ? skinDef.bodyColor
            : theme.surfaceBorderStrong;
        ctx.lineWidth = isLit ? 2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-r, 2);
        ctx.quadraticCurveTo(-r * 0.72, r * 0.92, 0, r * 0.92);
        ctx.quadraticCurveTo(r * 0.72, r * 0.92, r, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lamp rim lip
        ctx.fillStyle = isLit ? customRim : 'rgba(245, 185, 86, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 2, r, r * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isLit) {
          const flameFlicker = 0.92 + Math.sin(time * 8 + tile.col) * 0.08;
          ctx.fillStyle = '#FFB347';
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.08 * flameFlicker);
          ctx.quadraticCurveTo(r * 0.42, -r * 0.22, 0, 0);
          ctx.quadraticCurveTo(-r * 0.42, -r * 0.22, 0, -r * 1.08 * flameFlicker);
          ctx.fill();

          ctx.fillStyle = '#FFFDF0';
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.65 * flameFlicker);
          ctx.quadraticCurveTo(r * 0.22, -r * 0.16, 0, -1);
          ctx.quadraticCurveTo(-r * 0.22, -r * 0.16, 0, -r * 0.65 * flameFlicker);
          ctx.fill();
        } else {
          // Small unlit wick cue
          ctx.strokeStyle = theme.textMuted;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 1);
          ctx.lineTo(0, -r * 0.32);
          ctx.stroke();
        }

        if (showColorBlindSymbols && tile.color && tile.color !== 'white') {
          ctx.save();
          ctx.translate(0, r * 0.48);
          ctx.fillStyle = 'rgba(10, 8, 24, 0.85)';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
          ctx.fill();
          drawColorGlyph(ctx, tile.color, r * 0.86, '#FFFFFF', true);
          ctx.restore();
        }
      } else {
        // Festive hanging bauble target for Christmas (colour-matched & hollow when unlit)
        const rad = tileSize * 0.26;
        // Top hanging cap + brass eyelet loop
        ctx.strokeStyle = isLit ? '#F8D486' : 'rgba(232, 190, 101, 0.7)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, -rad - 5, 2.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = isLit ? '#F8D486' : 'rgba(232, 190, 101, 0.6)';
        ctx.fillRect(-4, -rad - 3, 8, 4.2);

        ctx.fillStyle = isLit ? pal.solid : pal.dark;
        ctx.globalAlpha = isLit ? 1 : 0.45;
        ctx.beginPath();
        ctx.arc(0, 1, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = isLit ? pal.core : pal.solid;
        ctx.lineWidth = isLit ? 2.4 : 2;
        ctx.beginPath();
        ctx.arc(0, 1, rad, 0, Math.PI * 2);
        ctx.stroke();

        // Inner glyph so colour requirement is readable without relying solely on hue
        if (showColorBlindSymbols) {
          ctx.save();
          ctx.translate(0, 1);
          ctx.fillStyle = 'rgba(10, 8, 24, 0.85)';
          ctx.beginPath();
          ctx.arc(0, 0, rad * 0.68, 0, Math.PI * 2);
          ctx.fill();
          drawColorGlyph(ctx, tile.color ?? 'white', rad * 1.24, '#FFFFFF', true);
          ctx.restore();
        } else if (tile.color && tile.color !== 'white') {
          ctx.save();
          ctx.translate(0, 1);
          ctx.globalAlpha = 0.52;
          drawColorGlyph(ctx, tile.color, rad * 1.05, isLit ? '#FFFFFF' : pal.solid, false);
          ctx.restore();
        } else {
          ctx.fillStyle = isLit ? '#FFFFFF' : theme.bgDeep;
          ctx.beginPath();
          ctx.arc(0, 1, tileSize * 0.085, 0, Math.PI * 2);
          ctx.fill();
        }

        // Wrong-colour shimmer ring when a mismatched beam hits the bauble
        if (isWrongColor) {
          const hitPulse = 0.5 + Math.sin(time * 9) * 0.5;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#FFFFFF';
          ctx.globalAlpha = 0.35 + hitPulse * 0.5;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 1, rad + 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    } else if (tile.kind === 'mirror') {
      // Interactive tile subtle selection cushion
      ctx.fillStyle = theme.accentSoft;
      ctx.strokeStyle = theme.surfaceBorderStrong;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(
        originX + tile.col * tileSize + 6,
        originY + tile.row * tileSize + 6,
        tileSize - 12,
        tileSize - 12,
        10,
      );
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      const angle = tile.orientation === '/' ? -Math.PI / 4 : Math.PI / 4;
      ctx.rotate(angle);

      // Backing frame of brass/gold mirror (neutral gold/frost on Christmas so red means red light)
      ctx.fillStyle = theme.id === 'christmas' ? theme.accent : theme.secondaryAccent;
      ctx.beginPath();
      ctx.roundRect(-tileSize * 0.34, -4.5, tileSize * 0.68, 9, 4);
      ctx.fill();

      // Reflective specular edge
      ctx.fillStyle = theme.beamCore;
      ctx.beginPath();
      ctx.roundRect(-tileSize * 0.31, -2, tileSize * 0.62, 4, 2);
      ctx.fill();
      ctx.restore();

      // Hint highlight ring when player taps Hint
      if (
        board.hintCoord &&
        board.hintCoord.col === tile.col &&
        board.hintCoord.row === tile.row
      ) {
        const hintPulse = 0.55 + Math.sin(time * 5.2) * 0.45;
        ctx.save();
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.6 + hintPulse * 0.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.roundRect(
          originX + tile.col * tileSize + 2,
          originY + tile.row * tileSize + 2,
          tileSize - 4,
          tileSize - 4,
          12,
        );
        ctx.stroke();
        ctx.restore();
      }
    } else if (tile.kind === 'arrow') {
      // 4-way Arrow Prism: redirects passing light along its luminous pointer
      const inset = Math.max(4, tileSize * 0.11);
      ctx.fillStyle = 'rgba(245, 194, 102, 0.14)';
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(
        originX + tile.col * tileSize + inset,
        originY + tile.row * tileSize + inset,
        tileSize - inset * 2,
        tileSize - inset * 2,
        Math.max(6, tileSize * 0.16),
      );
      ctx.fill();
      ctx.stroke();

      // Tiny 4-corner dots hinting 4-way rotation
      const dotR = Math.max(1.2, tileSize * 0.032);
      const dOff = tileSize * 0.28;
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.55;
      for (const [ox, oy] of [
        [-dOff, -dOff],
        [dOff, -dOff],
        [dOff, dOff],
        [-dOff, dOff],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(drawDirectionAngle(tile.direction ?? 'right'));

      // Luminous directional prism arrow pointing right in local space
      const len = tileSize * 0.28;
      const wing = tileSize * 0.18;
      ctx.strokeStyle = theme.id === 'christmas' ? theme.accent : theme.secondaryAccent;
      ctx.lineWidth = Math.max(2.6, tileSize * 0.09);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-len * 0.85, 0);
      ctx.lineTo(len * 0.72, 0);
      ctx.moveTo(len * 0.15, -wing);
      ctx.lineTo(len * 0.82, 0);
      ctx.lineTo(len * 0.15, wing);
      ctx.stroke();

      ctx.strokeStyle = theme.beamCore;
      ctx.lineWidth = Math.max(1.5, tileSize * 0.042);
      ctx.beginPath();
      ctx.moveTo(-len * 0.8, 0);
      ctx.lineTo(len * 0.68, 0);
      ctx.moveTo(len * 0.18, -wing * 0.88);
      ctx.lineTo(len * 0.76, 0);
      ctx.lineTo(len * 0.18, wing * 0.88);
      ctx.stroke();
      ctx.restore();

      if (
        board.hintCoord &&
        board.hintCoord.col === tile.col &&
        board.hintCoord.row === tile.row
      ) {
        const hintPulse = 0.55 + Math.sin(time * 5.2) * 0.45;
        ctx.save();
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.6 + hintPulse * 0.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.roundRect(
          originX + tile.col * tileSize + 2,
          originY + tile.row * tileSize + 2,
          tileSize - 4,
          tileSize - 4,
          12,
        );
        ctx.stroke();
        ctx.restore();
      }
    } else if (tile.kind === 'splitter') {
      // Crystal Splitter: translucent prism letting beam pass straight AND split 90°
      const inset = Math.max(4, tileSize * 0.11);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(
        originX + tile.col * tileSize + inset,
        originY + tile.row * tileSize + inset,
        tileSize - inset * 2,
        tileSize - inset * 2,
        Math.max(6, tileSize * 0.16),
      );
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      const angle = tile.orientation === '/' ? -Math.PI / 4 : Math.PI / 4;
      ctx.rotate(angle);

      // Frosted faceted crystal beam splitter bar
      const slabLen = tileSize * 0.66;
      const slabThick = Math.max(6, tileSize * 0.17);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-slabLen * 0.5, -slabThick * 0.5, slabLen, slabThick, 4);
      ctx.fill();
      ctx.stroke();

      // Center diamond facet indicating beam split point
      const d = slabThick * 0.68;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -d);
      ctx.lineTo(d, 0);
      ctx.lineTo(0, d);
      ctx.lineTo(-d, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (
        board.hintCoord &&
        board.hintCoord.col === tile.col &&
        board.hintCoord.row === tile.row
      ) {
        const hintPulse = 0.55 + Math.sin(time * 5.2) * 0.45;
        ctx.save();
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.6 + hintPulse * 0.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.roundRect(
          originX + tile.col * tileSize + 2,
          originY + tile.row * tileSize + 2,
          tileSize - 4,
          tileSize - 4,
          12,
        );
        ctx.stroke();
        ctx.restore();
      }
    } else if (tile.kind === 'portal') {
      // Twin Arch Portal: teleports incoming light to its paired portal
      const pid = (tile.portalId ?? 'a').toLowerCase();
      const isPairB = pid === 'b';
      const ringColor = isPairB ? '#2DD4BF' : '#C084FC';
      const coreColor = isPairB ? '#CCFBF1' : '#F3E8FF';
      const r = tileSize * 0.31;

      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, tileSize * 0.52);
      glow.addColorStop(0, isPairB ? 'rgba(45, 212, 191, 0.55)' : 'rgba(192, 132, 252, 0.55)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);

      ctx.save();
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = isPairB ? 'rgba(20, 83, 76, 0.72)' : 'rgba(59, 28, 92, 0.72)';
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = coreColor;
      ctx.font = `700 ${Math.max(9, Math.round(tileSize * 0.28))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pid.toUpperCase(), 0, 0.5);
      ctx.restore();
    }
  }

  ctx.restore();
}

export interface BackdropCache {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  themeId: WorldTheme['id'];
  showBoard: boolean;
}

export function buildBackdropCache(
  width: number,
  height: number,
  theme: WorldTheme,
  showBoard: boolean,
): BackdropCache {
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, width);
  offscreen.height = Math.max(1, height);
  const octx = offscreen.getContext('2d');
  if (octx) {
    // Deep atmospheric base gradient
    const bg = octx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, theme.bgDeep);
    bg.addColorStop(0.52, theme.bgMid);
    bg.addColorStop(1, theme.bgDeep);
    octx.fillStyle = bg;
    octx.fillRect(0, 0, width, height);

    // Soft warm radial pool centered slightly above middle
    const radialX = width * 0.5;
    const radialY = showBoard ? height * 0.48 : height * 0.36;
    const radialR = Math.max(width, height) * 0.62;
    const pool = octx.createRadialGradient(radialX, radialY, 12, radialX, radialY, radialR);
    pool.addColorStop(0, theme.bgRadial);
    pool.addColorStop(0.55, 'rgba(0,0,0,0)');
    octx.fillStyle = pool;
    octx.fillRect(0, 0, width, height);

    // Render subtle decorative horizon glow at the bottom when on menu screens
    if (!showBoard) {
      const horizon = octx.createRadialGradient(
        width * 0.5,
        height * 1.05,
        10,
        width * 0.5,
        height * 1.05,
        Math.max(width, height) * 0.55,
      );
      horizon.addColorStop(0, theme.accentSoft);
      horizon.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = horizon;
      octx.fillRect(0, 0, width, height);
    }
  }

  return {
    canvas: offscreen,
    width,
    height,
    themeId: theme.id,
    showBoard,
  };
}

// Layered world parallax scenes live in ./parallaxScenes.ts

/**
 * Reverent Sandhi Puja finale: lights exactly 108 pradeep lamps across
 * three concentric alpona rings (24 + 36 + 48 = 108) around the pandal center.
 */
function drawSandhiPuja108Lamps(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  time: number,
): void {
  const litCount = Math.round(Math.max(0, Math.min(1, progress)) * 108);
  if (litCount <= 0) return;

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = Math.min(width, height) * 0.48;
  const rings: Array<{ count: number; radius: number }> = [
    { count: 24, radius: maxR * 0.62 },
    { count: 36, radius: maxR * 0.8 },
    { count: 48, radius: maxR * 0.98 },
  ];

  ctx.save();
  let lampIdx = 0;
  for (const ring of rings) {
    ctx.strokeStyle = 'rgba(240, 199, 110, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < ring.count; i += 1) {
      if (lampIdx >= litCount) {
        ctx.restore();
        return;
      }
      const angle = (i / ring.count) * Math.PI * 2 - Math.PI / 2;
      const lx = cx + Math.cos(angle) * ring.radius;
      const ly = cy + Math.sin(angle) * ring.radius;
      const flicker = 0.88 + Math.sin(time * 6.5 + lampIdx * 0.7) * 0.12;

      ctx.fillStyle = `rgba(255, 195, 86, ${(0.45 * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 6 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF9E2';
      ctx.beginPath();
      ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
      ctx.fill();
      lampIdx += 1;
    }
  }
  ctx.restore();
}



function drawTreeStarCelebration(
  ctx: CanvasRenderingContext2D,
  layout: BoardLayout,
  tiles: readonly TileConfig[],
  progress: number,
  time: number,
): void {
  const starTile = tiles.find((t) => t.isTreeStar);
  if (!starTile || progress <= 0) return;

  const cx = layout.originX + (starTile.col + 0.5) * layout.tileSize;
  const cy = layout.originY + (starTile.row + 0.5) * layout.tileSize;
  const maxR = Math.min(layout.width, layout.height) * 0.65 * progress;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft golden aura halo
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, maxR);
  halo.addColorStop(0, 'rgba(255, 250, 210, 0.55)');
  halo.addColorStop(0.35, 'rgba(250, 204, 21, 0.28)');
  halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, maxR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating festive light rays
  ctx.rotate(time * 0.14);
  const rayCount = 12;
  for (let i = 0; i < rayCount; i += 1) {
    ctx.rotate((Math.PI * 2) / rayCount);
    const len = i % 2 === 0 ? maxR * 0.95 : maxR * 0.58;
    const grad = ctx.createLinearGradient(0, 0, 0, -len);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.46)');
    grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = i % 2 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnowflakeCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, radius * 0.24);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const a = (Math.PI / 3) * i;
    const dx = Math.cos(a) * radius;
    const dy = Math.sin(a) * radius;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBurstParticles(
  ctx: CanvasRenderingContext2D,
  burstParticles: readonly BurstParticle[],
  reducedMotion: boolean,
): void {
  if (reducedMotion || burstParticles.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < burstParticles.length; i += 1) {
    const p = burstParticles[i];
    const progress = Math.min(1, p.life / Math.max(0.01, p.maxLife));
    const alpha = Math.max(0, 1 - progress * progress);

    if (p.kind === 'snow-crystal') {
      ctx.globalAlpha = alpha * 0.92;
      drawSnowflakeCrystal(ctx, p.x, p.y, p.size * 1.45, p.rotation, p.color);
    } else if (p.kind === 'petal') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha * 0.88;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Glowing diya-spark or firework tail streak
      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 1.4;
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.kind === 'firework' ? p.color : '#FFF9DF';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - progress * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: WorldTheme,
  particles: AmbientParticle[],
  time: number,
  showBoard: boolean,
  board: CanvasBoardState | null,
  reducedMotion: boolean,
  backdropCache?: BackdropCache | null,
  illumination = 0,
  parallax: ParallaxOffset = { x: 0, y: 0 },
  burstParticles: readonly BurstParticle[] = [],
): BoardLayout | null {
  ctx.save();

  if (backdropCache) {
    ctx.drawImage(backdropCache.canvas, 0, 0, width, height);
  } else {
    ctx.fillStyle = theme.bgDeep;
    ctx.fillRect(0, 0, width, height);
  }

  // World-specific multi-layered parallax backdrop (varies per stage 1..18)
  const stageNumber = showBoard ? (board?.stageNumber ?? 1) : 1;
  if (theme.id === 'diwali') {
    const townGlow = showBoard ? illumination : 0.52;
    drawDiwaliRooftopsParallax(
      ctx,
      width,
      height,
      townGlow,
      reducedMotion ? 0 : time,
      reducedMotion,
      parallax,
      showBoard,
      stageNumber,
    );
  } else if (theme.id === 'durga-puja') {
    const pandalGlow = showBoard ? illumination : 0.48;
    const hasGates = Boolean(board?.tiles.some((t) => t.kind === 'gate'));
    drawKolkataPandalParallax(
      ctx,
      width,
      height,
      pandalGlow,
      reducedMotion ? 0 : time,
      board?.beatPhase ?? 0,
      hasGates,
      reducedMotion,
      parallax,
      showBoard,
      stageNumber,
    );
  } else if (theme.id === 'christmas') {
    const villageGlow = showBoard ? illumination : 0.52;
    drawSnowyVillageParallax(
      ctx,
      width,
      height,
      villageGlow,
      reducedMotion ? 0 : time,
      reducedMotion,
      parallax,
      Boolean(board?.isTreeStarFinale),
      Boolean(board?.completed),
      showBoard,
      stageNumber,
    );
  }

  // Ambient rotating geometric motif shifting gently with far parallax depth
  const motifRadius = Math.min(width, height) * (showBoard ? 0.44 : 0.36);
  const motifTime = reducedMotion ? 0 : time;
  drawWorldMotif(
    ctx,
    width * 0.5 + parallax.x * 8,
    (showBoard ? height * 0.5 : height * 0.42) + parallax.y * 4,
    motifRadius,
    theme,
    motifTime,
  );

  // Sandhi Puja 108-lamp concentric chain lighting finale
  if (showBoard && board?.isSandhiFinale && board.completed) {
    drawSandhiPuja108Lamps(
      ctx,
      width,
      height,
      board.sandhiProgress ?? 1,
      motifTime,
    );
  }

  // Ambient particles (world-styled embers, petals, crystal snow)
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    const color = theme.particleColors[p.colorIndex % theme.particleColors.length];
    const twinkle = reducedMotion ? 1 : 0.65 + Math.sin(p.phase * 1.6) * 0.35;
    ctx.globalAlpha = p.alpha * twinkle;

    if (theme.particleStyle === 'embers') {
      // Soft glowing diya ember halo + warm core
      ctx.fillStyle = color;
      ctx.globalAlpha = p.alpha * twinkle * 0.34;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = '#FFF5CE';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.radius * 0.85), 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.particleStyle === 'petals') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(reducedMotion ? i * 0.6 : p.phase * 0.7);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.55, p.radius * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Snow: alternate soft bokeh flakes and crisp 6-point crystal stars
      if (i % 2 === 0 && p.radius > 1.7) {
        drawSnowflakeCrystal(
          ctx,
          p.x,
          p.y,
          p.radius * 1.45,
          reducedMotion ? i * 0.4 : p.phase * 0.35,
          color,
        );
      } else {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  let layout: BoardLayout | null = null;
  if (showBoard && board) {
    layout = computeBoardLayout(width, height, board.cols, board.rows);
    if (board.isTreeStarFinale && board.completed) {
      drawTreeStarCelebration(
        ctx,
        layout,
        board.tiles,
        board.treeStarProgress ?? 1,
        motifTime,
      );
    }
    drawBoard(ctx, layout, board, theme, motifTime, reducedMotion ? 0.9 : 1);
  }

  // Interactive tap sparks, snow crystals & win fireworks
  drawBurstParticles(ctx, burstParticles, reducedMotion);

  ctx.restore();
  return layout;
}
