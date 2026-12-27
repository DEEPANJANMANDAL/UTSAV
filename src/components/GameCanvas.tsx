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
