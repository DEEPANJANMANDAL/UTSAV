import type { WorldTheme } from '../styles/theme';
import { tileKey } from './lightPath';
import type { Direction, GridCoord, TileConfig, TraceResult } from './types';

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

    // Wide outer atmospheric halo
    ctx.strokeStyle = theme.beamGlow;
    ctx.lineWidth = Math.max(10, tileSize * 0.22) * pulse;
    ctx.globalAlpha = 0.34 * pulseAlpha;
    ctx.beginPath();
    for (const seg of board.trace.segments) {
      const fx = originX + (seg.from.col + 0.5) * tileSize;
      const fy = originY + (seg.from.row + 0.5) * tileSize;
      const tx = originX + (seg.to.col + 0.5) * tileSize;
      const ty = originY + (seg.to.row + 0.5) * tileSize;
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    // Inner luminous beam core
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = theme.beamCore;
    ctx.lineWidth = Math.max(2.6, tileSize * 0.055);
    ctx.beginPath();
    for (const seg of board.trace.segments) {
      const fx = originX + (seg.from.col + 0.5) * tileSize;
      const fy = originY + (seg.from.row + 0.5) * tileSize;
      const tx = originX + (seg.to.col + 0.5) * tileSize;
      const ty = originY + (seg.to.row + 0.5) * tileSize;
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    // Subtle impact flare where the beam stops on a wall
    for (const seg of board.trace.segments) {
      if (!seg.hitWall) continue;
      const tx = originX + (seg.to.col + 0.5) * tileSize;
      const ty = originY + (seg.to.row + 0.5) * tileSize;
      ctx.fillStyle = theme.beamCore;
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(3.5, tileSize * 0.09) * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Render tiles (walls, emitters, mirrors, receivers)
  const litSet = new Set(board.trace.litReceivers);
  for (const tile of board.tiles) {
    const cx = originX + (tile.col + 0.5) * tileSize;
    const cy = originY + (tile.row + 0.5) * tileSize;

    if (tile.kind === 'wall') {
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
      // Brass diya/lamp housing
      ctx.fillStyle = theme.secondaryAccent;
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
      const isLit = litSet.has(tileKey(tile.col, tile.row));
      if (isLit) {
        const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, tileSize * 0.62);
        halo.addColorStop(0, theme.beamCore);
        halo.addColorStop(0.45, theme.receiverLitColor);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, cy);
      // Outer diamond receptacle
      ctx.strokeStyle = isLit ? theme.beamCore : theme.surfaceBorderStrong;
      ctx.fillStyle = isLit ? theme.receiverLitColor : theme.receiverColor;
      ctx.lineWidth = isLit ? 2.4 : 1.8;
      const rad = tileSize * 0.26;
      ctx.beginPath();
      ctx.moveTo(0, -rad);
      ctx.lineTo(rad, 0);
      ctx.lineTo(0, rad);
      ctx.lineTo(-rad, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner flame/core indicator
      ctx.fillStyle = isLit ? '#FFFFFF' : theme.bgDeep;
      ctx.beginPath();
      ctx.arc(0, 0, tileSize * 0.09, 0, Math.PI * 2);
      ctx.fill();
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

      // Backing frame of brass/gold mirror
      ctx.fillStyle = theme.secondaryAccent;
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
): BoardLayout | null {
  ctx.save();

  if (backdropCache) {
    ctx.drawImage(backdropCache.canvas, 0, 0, width, height);
  } else {
    ctx.fillStyle = theme.bgDeep;
    ctx.fillRect(0, 0, width, height);
  }

  // Ambient rotating geometric motif
  const motifRadius = Math.min(width, height) * (showBoard ? 0.44 : 0.36);
  const motifTime = reducedMotion ? 0 : time;
  drawWorldMotif(ctx, width * 0.5, showBoard ? height * 0.5 : height * 0.42, motifRadius, theme, motifTime);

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
    drawBoard(ctx, layout, board, theme, motifTime, reducedMotion ? 0.9 : 1);
  }

  ctx.restore();
  return layout;
}
