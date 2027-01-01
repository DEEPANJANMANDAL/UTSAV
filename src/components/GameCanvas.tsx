import { useEffect, useRef } from 'react';
import {
  buildBackdropCache,
  createParticlePool,
  hitTestBoardTile,
  renderFrame,
  updateAmbientParticles,
  type BackdropCache,
  type BoardLayout,
  type CanvasBoardState,
} from '../engine/canvasRenderer';
import {
  blendParallax,
  clampParallax,
  computeAmbientDrift,
} from '../engine/parallax';
import type { GridCoord } from '../engine/types';
import {
  createDiyaSparkBurst,
  createFireworkBurst,
  createPetalBurst,
  createSnowFlurryBurst,
  stepBurstParticles,
  type BurstParticle,
} from '../engine/visualEffects';
import type { WorldTheme } from '../styles/theme';

interface GameCanvasProps {
  theme: WorldTheme;
  showBoard: boolean;
  board: CanvasBoardState | null;
  reducedMotion: boolean;
  interactive?: boolean;
  onTileTap?: (coord: GridCoord) => void;
}

export function GameCanvas({
  theme,
  showBoard,
  board,
  reducedMotion,
  interactive = false,
  onTileTap,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mirror latest React props into a ref so the 60fps Canvas loop stays mounted
  // across HUD updates (moves, timer, pause) without resetting particles or backdrops.
  const stateRef = useRef({
    theme,
    showBoard,
    board,
    reducedMotion,
    onTileTap,
  });

  stateRef.current = {
    theme,
    showBoard,
    board,
    reducedMotion,
    onTileTap,
  };

  const layoutRef = useRef<BoardLayout | null>(null);
  const sizeRef = useRef({ width: 390, height: 844 });
  const burstParticlesRef = useRef<BurstParticle[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let backdropCache: BackdropCache | null = null;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = width > 900 ? 1 : Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      backdropCache = null;
    };

    updateSize();
    const particles = createParticlePool(
      sizeRef.current.width,
      sizeRef.current.height,
    );

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let currentIllumination = 0;
    const pointerParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };
    let pointerActive = 0;
    let wasCompleted = Boolean(stateRef.current.board?.completed);
    let diyaSparkTimer = 0.4;
    const scheduledBursts: Array<{ at: number; xFrac: number; yFrac: number; palette: string[] }> = [];

    const handlePointerMove = (e: PointerEvent) => {
      const { width, height } = sizeRef.current;
      pointerParallax.x = clampParallax((e.clientX / Math.max(1, width) - 0.5) * 2);
      pointerParallax.y = clampParallax((e.clientY / Math.max(1, height) - 0.5) * 2);
      pointerActive = 1;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      lastTs = now;
      elapsed += dt;

      const current = stateRef.current;
      const { width, height } = sizeRef.current;

      const isCompletedNow = Boolean(current.showBoard && current.board?.completed);
      if (isCompletedNow && !wasCompleted && !current.reducedMotion) {
        const fwPalette = [
          current.theme.accent,
          current.theme.secondaryAccent,
          current.theme.beamCore,
          '#EA6D89',
        ];
        burstParticlesRef.current.push(
          ...createFireworkBurst(width * 0.5, height * 0.24, fwPalette, 34, false),
        );
        scheduledBursts.push(
          { at: elapsed + 0.26, xFrac: 0.25, yFrac: 0.2, palette: fwPalette },
          { at: elapsed + 0.52, xFrac: 0.76, yFrac: 0.22, palette: fwPalette },
        );
      }
      wasCompleted = isCompletedNow;

      for (let i = scheduledBursts.length - 1; i >= 0; i -= 1) {
        const item = scheduledBursts[i];
        if (elapsed >= item.at) {
          burstParticlesRef.current.push(
            ...createFireworkBurst(
              width * item.xFrac,
              height * item.yFrac,
              item.palette,
              28,
              current.reducedMotion,
            ),
          );
          scheduledBursts.splice(i, 1);
        }
      }

      // Gentle ambient diya sparks rising from lit diyas on Diwali / Durga Puja stages
      if (
        !current.reducedMotion &&
        current.showBoard &&
        current.board &&
        current.theme.particleStyle === 'embers' &&
        layoutRef.current &&
        current.board.trace.litReceivers.length > 0
      ) {
        diyaSparkTimer -= dt;
        if (diyaSparkTimer <= 0) {
          diyaSparkTimer = 0.42;
          const litKeys = current.board.trace.litReceivers;
          const pick = litKeys[Math.floor(Math.random() * litKeys.length)];
          const [colStr, rowStr] = pick.split(',');
          const col = Number(colStr);
          const row = Number(rowStr);
          if (Number.isFinite(col) && Number.isFinite(row)) {
            const sx = layoutRef.current.originX + (col + 0.5) * layoutRef.current.tileSize;
            const sy = layoutRef.current.originY + (row + 0.35) * layoutRef.current.tileSize;
            burstParticlesRef.current.push(
              ...createDiyaSparkBurst(sx, sy, 3, false),
            );
          }
        }
      }

      const targetIllumination =
        current.showBoard && current.board && current.board.trace.totalReceivers > 0
          ? current.board.trace.litReceivers.length /
            current.board.trace.totalReceivers
          : 0;

      if (current.reducedMotion) {
        currentIllumination = targetIllumination;
      } else {
        const lerpRate = 1 - Math.exp(-dt * 4.5);
        currentIllumination += (targetIllumination - currentIllumination) * lerpRate;
      }

      if (
        !backdropCache ||
        backdropCache.width !== width ||
        backdropCache.height !== height ||
        backdropCache.themeId !== current.theme.id ||
        backdropCache.showBoard !== current.showBoard
      ) {
        backdropCache = buildBackdropCache(
          width,
          height,
          current.theme,
          current.showBoard,
        );
      }

      updateAmbientParticles(
        particles,
        dt,
        width,
        height,
        current.theme.particleStyle,
        current.reducedMotion,
      );

      stepBurstParticles(
        burstParticlesRef.current,
        dt,
        160,
        current.reducedMotion,
      );

      pointerActive = Math.max(0, pointerActive - dt * 0.25);
      const ambient = computeAmbientDrift(elapsed, current.reducedMotion);
      const targetParallax = blendParallax(
        pointerParallax,
        ambient,
        pointerActive,
        current.reducedMotion,
      );
      const parallaxLerp = current.reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
      currentParallax.x += (targetParallax.x - currentParallax.x) * parallaxLerp;
      currentParallax.y += (targetParallax.y - currentParallax.y) * parallaxLerp;

      layoutRef.current = renderFrame(
        ctx,
        width,
        height,
        current.theme,
        particles,
        elapsed,
        current.showBoard,
        current.board,
        current.reducedMotion,
        backdropCache,
        currentIllumination,
        currentParallax,
        burstParticlesRef.current,
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || !stateRef.current.onTileTap || !layoutRef.current) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const coord = hitTestBoardTile(layoutRef.current, localX, localY);
    if (coord) {
      const board = stateRef.current.board;
      const tappedTile = board?.tiles.find(
        (t) => t.col === coord.col && t.row === coord.row,
      );
      const isInteractiveTile =
        tappedTile &&
        !tappedTile.locked &&
        (tappedTile.kind === 'mirror' ||
          tappedTile.kind === 'splitter' ||
          tappedTile.kind === 'arrow');

      if (isInteractiveTile && !stateRef.current.reducedMotion) {
        const cx =
          layoutRef.current.originX +
          (coord.col + 0.5) * layoutRef.current.tileSize;
        const cy =
          layoutRef.current.originY +
          (coord.row + 0.5) * layoutRef.current.tileSize;
        const pStyle = stateRef.current.theme.particleStyle;
        if (pStyle === 'snow') {
          burstParticlesRef.current.push(
            ...createSnowFlurryBurst(cx, cy, 14, false),
          );
        } else if (pStyle === 'petals') {
          burstParticlesRef.current.push(
            ...createPetalBurst(cx, cy, 10, false),
            ...createDiyaSparkBurst(cx, cy, 6, false),
          );
        } else {
          burstParticlesRef.current.push(
            ...createDiyaSparkBurst(cx, cy, 14, false),
          );
        }
      }

      stateRef.current.onTileTap(coord);
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 h-full w-full overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        aria-label={
          showBoard
            ? `${theme.name} light puzzle board`
            : `${theme.name} atmospheric festival background`
        }
        onPointerDown={handlePointerDown}
        className={`block h-full w-full ${interactive ? 'cursor-pointer' : 'pointer-events-none'}`}
      />
    </div>
  );
}
