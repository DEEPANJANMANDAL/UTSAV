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
  gateOpen?: boolean;
  beatPhase?: number;
  isSandhiFinale?: boolean;
  sandhiProgress?: number;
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

    // Subtle impact flare where the beam stops on a wall or closed dhak gate
    for (const seg of board.trace.segments) {
      if (!seg.hitWall && !seg.hitGate) continue;
      const tx = originX + (seg.to.col + 0.5) * tileSize;
      const ty = originY + (seg.to.row + 0.5) * tileSize;
      ctx.fillStyle = seg.hitGate ? theme.accent : theme.beamCore;
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(3.8, tileSize * 0.1) * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Render tiles (walls, gates, emitters, mirrors, receivers)
  const litSet = new Set(board.trace.litReceivers);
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
        const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, tileSize * 0.65);
        halo.addColorStop(0, theme.beamCore);
        halo.addColorStop(0.45, theme.receiverLitColor);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, cy);

      if (theme.id === 'diwali' || theme.id === 'durga-puja') {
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
        // Outer diamond receptacle for other worlds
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
    drawBoard(ctx, layout, board, theme, motifTime, reducedMotion ? 0.9 : 1);
  }

  ctx.restore();
  return layout;
}
