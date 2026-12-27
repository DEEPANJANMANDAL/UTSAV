import type { WorldTheme } from '../styles/theme';
import { tileKey } from './lightPath';
import type {
  Direction,
  GridCoord,
  LightColor,
  TileConfig,
  TraceResult,
} from './types';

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
): void {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.fillStyle = strokeStyle;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = radius * 0.45;
  if (color === 'red') {
    // Crisp ruby diamond emblem (non-hue-only cue)
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.82, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.82, 0);
    ctx.closePath();
    ctx.stroke();
  } else if (color === 'green') {
    // Evergreen holly chevron
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(r * 0.85, r * 0.45);
    ctx.lineTo(0, r * 0.95);
    ctx.lineTo(-r * 0.85, r * 0.45);
    ctx.closePath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(0, r * 0.95);
    ctx.stroke();
  } else if (color === 'yellow') {
    // Golden 4-point sparkle
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.lineTo(r * 0.32, -r * 0.32);
    ctx.lineTo(r * 1.1, 0);
    ctx.lineTo(r * 0.32, r * 0.32);
    ctx.lineTo(0, r * 1.1);
    ctx.lineTo(-r * 0.32, r * 0.32);
    ctx.lineTo(-r * 1.1, 0);
    ctx.lineTo(-r * 0.32, -r * 0.32);
    ctx.closePath();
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
  const sideMargin = isCompact ? 22 : 48;
  const topReserve = isCompact ? 124 : 132;
  const bottomReserve = isCompact ? 104 : 96;

  const availW = Math.max(200, viewWidth - sideMargin * 2);
  const availH = Math.max(200, viewHeight - topReserve - bottomReserve);

  const rawTile = Math.floor(Math.min(availW / cols, availH / rows));
  const tileSize = Math.max(40, Math.min(rawTile, 92));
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

      // Subtle inner non-hue-only glyph
      drawColorGlyph(ctx, tile.color, r * 1.12, pal.core);

      // Glass specular highlight crescent
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.25, r * 0.13, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else if (tile.kind === 'emitter') {
      const angle = drawDirectionAngle(tile.direction ?? 'right');
      const flicker = 0.92 + Math.sin(time * 7.2) * 0.08;
      const glow = ctx.createRadialGradient(
        cx,
        cy,
        2,
        cx,
        cy,
        tileSize * 0.54 * flicker,
      );
      glow.addColorStop(0, theme.beamCore);
      glow.addColorStop(0.35, theme.emitterColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * 0.54 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      // Neutral brass housing on Christmas so red stays exclusively for red light/baubles
      ctx.fillStyle = theme.id === 'christmas' ? theme.accent : theme.secondaryAccent;
      ctx.strokeStyle = theme.beamCore;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, tileSize * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Teardrop flame pointing along beam direction
      const fLen = tileSize * 0.22 * flicker;
      ctx.fillStyle = theme.beamCore;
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

        // Crisp inner diamond highlight
        ctx.fillStyle = isLit ? '#FFFFFF' : 'rgba(254, 252, 232, 0.4)';
        drawStarPolygon(ctx, outerR * 0.42, innerR * 0.38, 4);
        ctx.fill();
      } else if (theme.id === 'diwali' || theme.id === 'durga-puja') {
        // Traditional clay diya / brass pradeep lamp bowl
        const r = tileSize * 0.28;
        ctx.fillStyle = isLit
          ? theme.id === 'durga-puja'
            ? '#D4A14B'
            : '#D97736'
          : theme.receiverColor;
        ctx.strokeStyle = isLit ? theme.beamCore : theme.surfaceBorderStrong;
        ctx.lineWidth = isLit ? 2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-r, 2);
        ctx.quadraticCurveTo(-r * 0.72, r * 0.92, 0, r * 0.92);
        ctx.quadraticCurveTo(r * 0.72, r * 0.92, r, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lamp rim lip
        ctx.fillStyle = isLit ? '#F8D486' : 'rgba(245, 185, 86, 0.35)';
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
        if (tile.color && tile.color !== 'white') {
          ctx.save();
          ctx.translate(0, 1);
          drawColorGlyph(ctx, tile.color, rad * 1.1, isLit ? '#FFFFFF' : pal.solid);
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

function drawDiwaliTown(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  illumination: number,
  time: number,
  reducedMotion: boolean,
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const baseHeight = Math.min(180, Math.max(110, height * 0.2));
  const horizonY = height;

  ctx.save();

  // Smooth atmospheric sky glow rising from the town as diyas light up
  if (glow > 0.01) {
    const skyWash = ctx.createLinearGradient(0, height * 0.25, 0, height);
    skyWash.addColorStop(0, 'rgba(245, 158, 11, 0)');
    skyWash.addColorStop(0.55, `rgba(245, 158, 11, ${(glow * 0.16).toFixed(3)})`);
    skyWash.addColorStop(0.82, `rgba(255, 186, 73, ${(glow * 0.34).toFixed(3)})`);
    skyWash.addColorStop(1, `rgba(253, 224, 136, ${(glow * 0.42).toFixed(3)})`);
    ctx.fillStyle = skyWash;
    ctx.fillRect(0, height * 0.25, width, height * 0.75);
  }
  ctx.globalAlpha = 1;

  // Deterministic festive town silhouette repeating cleanly across mobile & desktop
  const unitW = Math.max(220, Math.min(340, width * 0.8));
  const copies = Math.ceil(width / unitW) + 1;
  const startX = -((copies * unitW - width) / 2);

  for (let c = 0; c < copies; c += 1) {
    const ox = startX + c * unitW;
    const s = unitW / 320;

    // Back row faint silhouettes
    ctx.fillStyle = glow > 0.5 ? '#261515' : '#180E12';
    ctx.beginPath();
    ctx.moveTo(ox, horizonY);
    ctx.lineTo(ox, horizonY - 62 * s);
    ctx.lineTo(ox + 42 * s, horizonY - 62 * s);
    ctx.lineTo(ox + 42 * s, horizonY - 92 * s);
    // Temple shikhara dome
    ctx.quadraticCurveTo(ox + 62 * s, horizonY - 126 * s, ox + 78 * s, horizonY - 92 * s);
    ctx.lineTo(ox + 78 * s, horizonY - 56 * s);
    ctx.lineTo(ox + 132 * s, horizonY - 56 * s);
    ctx.lineTo(ox + 132 * s, horizonY - 84 * s);
    ctx.lineTo(ox + 178 * s, horizonY - 84 * s);
    // Rounded haveli dome
    ctx.arc(ox + 206 * s, horizonY - 76 * s, 26 * s, Math.PI, 0, false);
    ctx.lineTo(ox + 232 * s, horizonY - 52 * s);
    ctx.lineTo(ox + 286 * s, horizonY - 52 * s);
    ctx.lineTo(ox + 286 * s, horizonY - 78 * s);
    ctx.lineTo(ox + 320 * s, horizonY - 78 * s);
    ctx.lineTo(ox + 320 * s, horizonY);
    ctx.closePath();
    ctx.fill();

    // Foreground rooftops
    ctx.fillStyle = '#110A0D';
    ctx.fillRect(ox + 10 * s, horizonY - 46 * s, 68 * s, 46 * s);
    ctx.fillRect(ox + 92 * s, horizonY - 38 * s, 88 * s, 38 * s);
    ctx.fillRect(ox + 196 * s, horizonY - 52 * s, 72 * s, 52 * s);
    ctx.fillRect(ox + 276 * s, horizonY - 40 * s, 44 * s, 40 * s);

    // Subtle roofline trim brightening as diyas glow
    ctx.fillStyle = `rgba(245, 185, 86, ${(0.08 + glow * 0.42).toFixed(3)})`;
    ctx.fillRect(ox + 10 * s, horizonY - 46 * s, 68 * s, 2);
    ctx.fillRect(ox + 92 * s, horizonY - 38 * s, 88 * s, 2);
    ctx.fillRect(ox + 196 * s, horizonY - 52 * s, 72 * s, 2);
    ctx.fillRect(ox + 276 * s, horizonY - 40 * s, 44 * s, 2);

    // Lit arched windows across houses (kept above bottom footer copy)
    const windowCoords: Array<[number, number]> = [
      [22, 36],
      [44, 36],
      [62, 36],
      [54, 76],
      [108, 30],
      [130, 30],
      [154, 30],
      [148, 68],
      [164, 68],
      [212, 40],
      [234, 40],
      [252, 40],
      [204, 74],
      [292, 32],
    ];

    for (let i = 0; i < windowCoords.length; i += 1) {
      const [wx, wy] = windowCoords[i];
      const twinkle = reducedMotion ? 1 : 0.88 + Math.sin(time * 3 + i * 1.7) * 0.12;
      const winAlpha = (0.06 + glow * 0.88) * twinkle;
      ctx.fillStyle =
        glow > 0.35
          ? `rgba(255, 220, 128, ${winAlpha.toFixed(3)})`
          : `rgba(245, 166, 35, ${winAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(
        ox + wx * s,
        horizonY - wy * s,
        7 * s,
        10 * s,
        [4 * s, 4 * s, 1, 1],
      );
      ctx.fill();
    }

    // String of rooftop diya fairy lights glowing along the skyline
    const garlandAlpha = 0.08 + glow * 0.86;
    ctx.fillStyle = `rgba(255, 232, 163, ${garlandAlpha.toFixed(3)})`;
    for (let lx = 14; lx <= 308; lx += 16) {
      const sag = Math.sin((lx / 320) * Math.PI * 3) * 4 * s;
      ctx.beginPath();
      ctx.arc(ox + lx * s, horizonY - 56 * s + sag, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft dark scrim at the bottom edge so footer text and HUD dock stay crisp
  const bottomScrim = ctx.createLinearGradient(0, height - 46, 0, height);
  bottomScrim.addColorStop(0, 'rgba(12, 7, 10, 0)');
  bottomScrim.addColorStop(1, 'rgba(12, 7, 10, 0.88)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 46, width, 46);

  ctx.restore();
}

function drawDurgaPujaPandal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  illumination: number,
  time: number,
  beatPhase: number,
  hasGates: boolean,
  reducedMotion: boolean,
  showBoard: boolean,
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const beatRipple = hasGates ? Math.max(0, 1 - beatPhase * 2.4) : 0;

  ctx.save();

  // Warm vermilion-and-gold horizon glow rising gently behind the pandal
  const skyWash = ctx.createLinearGradient(0, height * 0.16, 0, height);
  skyWash.addColorStop(0, 'rgba(180, 48, 56, 0)');
  skyWash.addColorStop(0.55, `rgba(185, 58, 62, ${(0.08 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(0.84, `rgba(240, 185, 92, ${(0.12 + glow * 0.28).toFixed(3)})`);
  skyWash.addColorStop(1, `rgba(255, 226, 168, ${(0.14 + glow * 0.32).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.16, width, height * 0.84);

  // Subtle upper pandal mandap scalloped canopy positioned safely below HUD text
  const canopyY = showBoard ? 118 : Math.min(92, height * 0.11);
  const scallopCount = Math.max(5, Math.floor(width / 64));
  const scallopW = width / scallopCount;
  ctx.strokeStyle = `rgba(240, 199, 110, ${(0.18 + glow * 0.26 + beatRipple * 0.14).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < scallopCount; i += 1) {
    const sx = i * scallopW;
    ctx.moveTo(sx, canopyY);
    ctx.quadraticCurveTo(sx + scallopW * 0.5, canopyY + 13, sx + scallopW, canopyY);
  }
  ctx.stroke();

  // Hanging brass pradeep lights at scallop crests
  for (let i = 1; i < scallopCount; i += 1) {
    const tx = i * scallopW;
    const ty = canopyY + 8;
    const flicker = reducedMotion ? 1 : 0.88 + Math.sin(time * 3.8 + i * 1.1) * 0.12;
    ctx.strokeStyle = `rgba(240, 199, 110, ${(0.18 + glow * 0.18).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx, canopyY);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 224, 148, ${((0.22 + glow * 0.55 + beatRipple * 0.16) * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(tx, ty + 1.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Symmetrical lower pandal arched colonnade silhouette
  const archUnit = Math.max(68, Math.min(104, width / 5));
  const archCount = Math.ceil(width / archUnit);
  const archStartX = -((archCount * archUnit - width) / 2);
  const archBaseH = Math.min(118, Math.max(84, height * 0.13));

  ctx.fillStyle = '#180B11';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height - archBaseH * 0.72);
  for (let i = 0; i < archCount; i += 1) {
    const ax = archStartX + i * archUnit;
    ctx.lineTo(ax + archUnit * 0.12, height - archBaseH * 0.72);
    ctx.quadraticCurveTo(
      ax + archUnit * 0.5,
      height - archBaseH * 1.24,
      ax + archUnit * 0.88,
      height - archBaseH * 0.72,
    );
    ctx.lineTo(ax + archUnit, height - archBaseH * 0.72);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Gold & alta arch trim pulsing softly on dhak drum beats
  ctx.strokeStyle = `rgba(240, 199, 110, ${(0.16 + glow * 0.36 + beatRipple * 0.28).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < archCount; i += 1) {
    const ax = archStartX + i * archUnit;
    ctx.moveTo(ax + archUnit * 0.12, height - archBaseH * 0.72);
    ctx.quadraticCurveTo(
      ax + archUnit * 0.5,
      height - archBaseH * 1.24,
      ax + archUnit * 0.88,
      height - archBaseH * 0.72,
    );
  }
  ctx.stroke();

  // Hanging marigold/brass lamps nestled inside each arch
  for (let i = 0; i < archCount; i += 1) {
    const lx = archStartX + (i + 0.5) * archUnit;
    const ly = height - archBaseH * 0.8;
    const flicker = reducedMotion ? 1 : 0.9 + Math.sin(time * 4 + i * 1.3) * 0.1;
    ctx.fillStyle = `rgba(255, 214, 130, ${((0.2 + glow * 0.72 + beatRipple * 0.15) * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Calm dark scrim along the bottom edge so HUD buttons stay crisp
  const bottomScrim = ctx.createLinearGradient(0, height - 76, 0, height);
  bottomScrim.addColorStop(0, 'rgba(18, 9, 14, 0)');
  bottomScrim.addColorStop(1, 'rgba(18, 9, 14, 0.92)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 76, width, 76);

  ctx.restore();
}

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

function drawChristmasVillage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  illumination: number,
  time: number,
  reducedMotion: boolean,
  isTreeFinale: boolean,
  completed: boolean,
  showBoard: boolean,
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  ctx.save();

  // Smooth winter twilight wash warming subtly as baubles light up
  const skyWash = ctx.createLinearGradient(0, height * 0.16, 0, height);
  skyWash.addColorStop(0, 'rgba(20, 48, 52, 0)');
  skyWash.addColorStop(0.55, `rgba(28, 72, 74, ${(0.08 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(0.84, `rgba(232, 190, 101, ${(0.05 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(1, `rgba(218, 238, 240, ${(0.08 + glow * 0.16).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.16, width, height * 0.84);

  // Subtle background village Christmas tree silhouette for the finale (or title/menu)
  if (isTreeFinale || !showBoard) {
    const tcx = width * 0.5;
    const baseY = height - 86;
    const treeH = showBoard ? Math.min(height * 0.64, 520) : Math.min(height * 0.5, 380);
    const halfW = Math.min(width * 0.36, treeH * 0.44);

    ctx.fillStyle = `rgba(14, 42, 36, ${showBoard ? 0.48 : 0.34})`;
    for (let tier = 0; tier < 3; tier += 1) {
      const topY = baseY - treeH * (1 - tier * 0.22);
      const botY = baseY - treeH * (0.48 - tier * 0.24);
      const w = halfW * (0.62 + tier * 0.22);
      ctx.beginPath();
      ctx.moveTo(tcx, topY);
      ctx.lineTo(tcx + w, botY);
      ctx.lineTo(tcx - w, botY);
      ctx.closePath();
      ctx.fill();
    }

    // String-light dots on the village tree twinkling brightly once solved
    const dotColors = ['#FF5A63', '#34D399', '#FACC15', '#FFFBE8'];
    for (let i = 0; i < 24; i += 1) {
      const frac = i / 23;
      const ly = baseY - treeH * (0.12 + frac * 0.78);
      const maxX = halfW * (1 - frac * 0.82);
      const lx = tcx + Math.sin(i * 2.4) * maxX * 0.82;
      const twinkle = reducedMotion ? 1 : 0.7 + Math.sin(time * 4.5 + i * 1.1) * 0.3;
      const alpha = (completed ? 0.88 : 0.14 + glow * 0.48) * twinkle;
      ctx.fillStyle = dotColors[i % dotColors.length];
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(lx, ly, completed ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Rolling snowy hills framing the horizon
  const hillBase = height - Math.min(92, Math.max(72, height * 0.1));
  ctx.fillStyle = '#112529';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, hillBase + 14);
  ctx.quadraticCurveTo(width * 0.25, hillBase - 22, width * 0.54, hillBase + 6);
  ctx.quadraticCurveTo(width * 0.8, hillBase + 26, width, hillBase - 14);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Frost rim shimmer across the snow ridge
  ctx.strokeStyle = `rgba(214, 236, 238, ${(0.18 + glow * 0.24).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, hillBase + 14);
  ctx.quadraticCurveTo(width * 0.25, hillBase - 22, width * 0.54, hillBase + 6);
  ctx.quadraticCurveTo(width * 0.8, hillBase + 26, width, hillBase - 14);
  ctx.stroke();

  // Cozy snowy village cottages & pine trees nestled along the ridge (kept clear of bottom buttons)
  const unitW = Math.max(220, Math.min(340, width * 0.82));
  const copies = Math.ceil(width / unitW) + 1;
  const startX = -((copies * unitW - width) / 2);

  for (let c = 0; c < copies; c += 1) {
    const ox = startX + c * unitW;
    const s = unitW / 320;
    const ground = height - 48;

    // Two evergreen pines per cluster
    const drawPine = (px: number, ph: number) => {
      ctx.fillStyle = '#0D211F';
      ctx.beginPath();
      ctx.moveTo(px, ground - ph);
      ctx.lineTo(px + 13 * s, ground - ph * 0.3);
      ctx.lineTo(px - 13 * s, ground - ph * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px, ground - ph * 0.72);
      ctx.lineTo(px + 17 * s, ground);
      ctx.lineTo(px - 17 * s, ground);
      ctx.closePath();
      ctx.fill();
    };
    drawPine(ox + 26 * s, 68 * s);
    drawPine(ox + 290 * s, 62 * s);

    // Cottage silhouettes with snow caps
    const drawCottage = (hx: number, hw: number, hh: number, winOffsets: number[]) => {
      const hy = ground - hh;
      ctx.fillStyle = '#132024';
      ctx.fillRect(hx, hy, hw, hh);
      // Roof
      ctx.beginPath();
      ctx.moveTo(hx - 6 * s, hy + 2);
      ctx.lineTo(hx + hw * 0.5, hy - 22 * s);
      ctx.lineTo(hx + hw + 6 * s, hy + 2);
      ctx.closePath();
      ctx.fill();
      // Snow cap stroke
      ctx.strokeStyle = `rgba(235, 246, 248, ${(0.35 + glow * 0.25).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx - 5 * s, hy + 1);
      ctx.lineTo(hx + hw * 0.5, hy - 22 * s);
      ctx.lineTo(hx + hw + 5 * s, hy + 1);
      ctx.stroke();

      // Glowing cottage windows brightening with baubles
      for (const wx of winOffsets) {
        const flicker = reducedMotion ? 1 : 0.9 + Math.sin(time * 3.1 + wx) * 0.1;
        ctx.fillStyle = `rgba(255, 214, 128, ${((0.18 + glow * 0.78) * flicker).toFixed(3)})`;
        ctx.fillRect(hx + wx * s, hy + 10 * s, 7 * s, 9 * s);
      }
    };

    drawCottage(ox + 64 * s, 46 * s, 32 * s, [10, 28]);
    drawCottage(ox + 150 * s, 54 * s, 38 * s, [10, 24, 38]);
    drawCottage(ox + 228 * s, 40 * s, 28 * s, [16]);
  }

  // Calm dark scrim along the bottom edge so HUD buttons stay legible
  const bottomScrim = ctx.createLinearGradient(0, height - 76, 0, height);
  bottomScrim.addColorStop(0, 'rgba(9, 18, 21, 0)');
  bottomScrim.addColorStop(1, 'rgba(9, 18, 21, 0.94)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 76, width, 76);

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
): BoardLayout | null {
  ctx.save();

  if (backdropCache) {
    ctx.drawImage(backdropCache.canvas, 0, 0, width, height);
  } else {
    ctx.fillStyle = theme.bgDeep;
    ctx.fillRect(0, 0, width, height);
  }

  // World-specific atmospheric backdrop
  if (theme.id === 'diwali') {
    const townGlow = showBoard ? illumination : 0.45;
    drawDiwaliTown(ctx, width, height, townGlow, reducedMotion ? 0 : time, reducedMotion);
  } else if (theme.id === 'durga-puja') {
    const pandalGlow = showBoard ? illumination : 0.42;
    const hasGates = Boolean(board?.tiles.some((t) => t.kind === 'gate'));
    drawDurgaPujaPandal(
      ctx,
      width,
      height,
      pandalGlow,
      reducedMotion ? 0 : time,
      board?.beatPhase ?? 0,
      hasGates,
      reducedMotion,
      showBoard,
    );
  } else if (theme.id === 'christmas') {
    const villageGlow = showBoard ? illumination : 0.45;
    drawChristmasVillage(
      ctx,
      width,
      height,
      villageGlow,
      reducedMotion ? 0 : time,
      reducedMotion,
      Boolean(board?.isTreeStarFinale),
      Boolean(board?.completed),
      showBoard,
    );
  }

  // Ambient rotating geometric motif
  const motifRadius = Math.min(width, height) * (showBoard ? 0.44 : 0.36);
  const motifTime = reducedMotion ? 0 : time;
  drawWorldMotif(ctx, width * 0.5, showBoard ? height * 0.5 : height * 0.42, motifRadius, theme, motifTime);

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

  // Ambient particles (pooled)
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    const twinkle = reducedMotion ? 1 : 0.65 + Math.sin(p.phase * 1.6) * 0.35;
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = theme.particleColors[p.colorIndex % theme.particleColors.length];
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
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

  ctx.restore();
  return layout;
}
