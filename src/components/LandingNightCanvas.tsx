import { useEffect, useRef } from 'react';

interface LandingNightCanvasProps {
  reducedMotion: boolean;
  paused?: boolean;
  className?: string;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface SkyLantern {
  x: number;
  y: number;
  size: number;
  speed: number;
  swayOffset: number;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FireworkShell {
  x: number;
  y: number;
  targetY: number;
  vy: number;
  color: string;
}

const FIREWORK_COLORS = ['#E3B25B', '#DF6B7F', '#3BB2A4'] as const;
const MAX_SPARKS = 64;
const MAX_SHELLS = 2;

export function LandingNightCanvas({
  reducedMotion,
  paused = false,
  className = '',
}: LandingNightCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let isVisible = true;
    let isPageVisible = !document.hidden;
    let stars: Star[] = [];
    let lanterns: SkyLantern[] = [];
    const shells: FireworkShell[] = [];
    const sparks: FireworkSpark[] = [];
    let nextFireworkTimer = 1.6;
    let colorCursor = 0;

    const seedScene = () => {
      const compact = width < 640;
      const starCount = compact ? 42 : 70;
      stars = Array.from({ length: starCount }, (_, i) => ({
        x: ((i * 73.13 + 17.5) % 100) / 100,
        y: ((i * 41.7 + 9.2) % 66) / 100,
        r: i % 5 === 0 ? 1.6 : 0.95 + (i % 3) * 0.25,
        phase: i * 1.13,
      }));

      const lanternCount = compact ? 7 : 11;
      lanterns = Array.from({ length: lanternCount }, (_, i) => ({
        x: ((i * 0.145 + 0.08) % 0.9) + 0.05,
        y: 0.16 + ((i * 0.23) % 0.62),
        size: compact ? 8 + (i % 3) * 2.5 : 10 + (i % 4) * 2.5,
        speed: 0.011 + (i % 4) * 0.003,
        swayOffset: i * 1.9,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width || window.innerWidth);
      height = Math.max(1, rect.height || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedScene();
    };

    const drawTownSilhouette = (time: number) => {
      const baseH = height;
      const farY = height * 0.79;
      const nearY = height * 0.855;

      // Far indigo ridge skyline
      ctx.fillStyle = '#0F0D24';
      ctx.beginPath();
      ctx.moveTo(0, baseH);
      const step = width < 640 ? 48 : 68;
      let idx = 0;
      for (let x = 0; x <= width + step; x += step) {
        const h = 28 + ((idx * 37) % 52);
        const topY = farY - h;
        ctx.lineTo(x, topY);
        if (idx % 4 === 1) {
          // Gentle temple/haveli dome silhouette
          ctx.quadraticCurveTo(x + step * 0.5, topY - 26, x + step, topY);
        } else {
          ctx.lineTo(x + step * 0.92, topY);
        }
        idx += 1;
      }
      ctx.lineTo(width, baseH);
      ctx.closePath();
      ctx.fill();

      // Near town rooftop ledge
      ctx.fillStyle = '#0A0918';
      ctx.beginPath();
      ctx.moveTo(0, baseH);
      const nStep = width < 640 ? 58 : 88;
      let nIdx = 0;
      for (let x = 0; x <= width + nStep; x += nStep) {
        const topY = nearY - ((nIdx * 23) % 28);
        ctx.lineTo(x, topY);
        ctx.lineTo(x + nStep * 0.94, topY);
        nIdx += 1;
      }
      ctx.lineTo(width, baseH);
      ctx.closePath();
      ctx.fill();

      // Tiny warm glowing windows tucked in silhouette
      ctx.fillStyle = 'rgba(227, 178, 91, 0.55)';
      const winCount = width < 640 ? 10 : 18;
      for (let i = 0; i < winCount; i += 1) {
        const wx = ((i + 0.4) / winCount) * width;
        const wy = nearY - 8 + (i % 3) * 11;
        const twinkle = reducedMotion ? 0.65 : 0.48 + 0.25 * Math.sin(time * 1.4 + i * 2.1);
        ctx.globalAlpha = twinkle;
        ctx.fillRect(wx, wy, 4, 6);
      }
      ctx.globalAlpha = 1;
    };

    const drawDiyaRows = (time: number) => {
      const compact = width < 640;
      const backCount = compact ? 7 : 13;
      const frontCount = compact ? 9 : 17;

      const drawRow = (count: number, y: number, scale: number, alpha: number) => {
        for (let i = 0; i < count; i += 1) {
          const x = ((i + 0.5) / count) * width;
          const flicker = reducedMotion
            ? 1
            : 0.9 + 0.14 * Math.sin(time * 5.2 + i * 1.9);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(x, y);
          ctx.scale(scale, scale);

          // Soft ambient diya glow pool
          const g = ctx.createRadialGradient(0, -6, 0, 0, -6, 22 * flicker);
          g.addColorStop(0, 'rgba(255, 224, 146, 0.45)');
          g.addColorStop(0.5, 'rgba(227, 178, 91, 0.16)');
          g.addColorStop(1, 'rgba(227, 178, 91, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, -6, 22 * flicker, 0, Math.PI * 2);
          ctx.fill();

          // Tiny terracotta/brass diya bowl
          ctx.fillStyle = '#6E3B1D';
          ctx.beginPath();
          ctx.moveTo(-7, 0);
          ctx.lineTo(7, 0);
          ctx.quadraticCurveTo(5, 5, 0, 5.5);
          ctx.quadraticCurveTo(-5, 5, -7, 0);
          ctx.closePath();
          ctx.fill();

          // Flame droplet
          const fH = 9.5 * flicker;
          ctx.fillStyle = '#E3B25B';
          ctx.beginPath();
          ctx.moveTo(0, -fH);
          ctx.quadraticCurveTo(4.2, -3, 0, 0.5);
          ctx.quadraticCurveTo(-4.2, -3, 0, -fH);
          ctx.fill();

          ctx.fillStyle = '#FFF5D1';
          ctx.beginPath();
          ctx.arc(0, -2.8, 1.7, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      };

      drawRow(backCount, height * 0.905, compact ? 0.85 : 0.95, 0.72);
      drawRow(frontCount, height * 0.955, compact ? 1.0 : 1.15, 0.96);
    };

    const drawLanterns = (time: number, dt: number) => {
      for (const l of lanterns) {
        if (!reducedMotion) {
          l.y -= l.speed * dt;
          if (l.y < -0.08) {
            l.y = 0.84;
          }
        }
        const sway = reducedMotion ? 0 : Math.sin(time * 0.55 + l.swayOffset) * 14;
        const lx = l.x * width + sway;
        const ly = l.y * height;

        // Halo glow
        const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, l.size * 3.1);
        halo.addColorStop(0, 'rgba(255, 214, 130, 0.34)');
        halo.addColorStop(0.5, 'rgba(227, 178, 91, 0.12)');
        halo.addColorStop(1, 'rgba(227, 178, 91, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, ly, l.size * 3.1, 0, Math.PI * 2);
        ctx.fill();

        // Warm lantern body
        ctx.fillStyle = 'rgba(244, 189, 102, 0.85)';
        ctx.beginPath();
        ctx.roundRect(lx - l.size * 0.5, ly - l.size * 0.65, l.size, l.size * 1.25, 4);
        ctx.fill();

        ctx.fillStyle = '#FFF5D6';
        ctx.beginPath();
        ctx.arc(lx, ly + l.size * 0.25, l.size * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawStaticStarburst = (cx: number, cy: number, color: string, radius: number) => {
      ctx.save();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.4);
      g.addColorStop(0, `${color}55`);
      g.addColorStop(1, `${color}00`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      const rays = 14;
      for (let i = 0; i < rays; i += 1) {
        const a = (Math.PI * 2 * i) / rays;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * radius * 0.22, cy + Math.sin(a) * radius * 0.22);
        ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
        ctx.stroke();
      }
      ctx.restore();
    };

    const spawnShell = () => {
      if (shells.length >= MAX_SHELLS) return;
      const color = FIREWORK_COLORS[colorCursor % FIREWORK_COLORS.length];
      colorCursor += 1;
      shells.push({
        x: (0.14 + Math.random() * 0.72) * width,
        y: height * 0.8,
        targetY: (0.14 + Math.random() * 0.28) * height,
        vy: -(210 + Math.random() * 75),
        color,
      });
    };

    const burstShell = (shell: FireworkShell) => {
      const count = width < 640 ? 18 : 24;
      for (let i = 0; i < count; i += 1) {
        if (sparks.length >= MAX_SPARKS) break;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 44 + Math.random() * 88;
        sparks.push({
          x: shell.x,
          y: shell.targetY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.55,
          color: shell.color,
          size: 1.5 + Math.random() * 1.5,
        });
      }
    };

    const renderFrame = (time: number, dt: number) => {
      // Deep indigo night sky
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#0C0A1E');
      sky.addColorStop(0.55, '#14122B');
      sky.addColorStop(1, '#221B3A');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Subtle horizon glow behind town
      const horizon = ctx.createRadialGradient(
        width * 0.5,
        height * 0.88,
        0,
        width * 0.5,
        height * 0.88,
        Math.max(width, height) * 0.55,
      );
      horizon.addColorStop(0, 'rgba(227, 178, 91, 0.14)');
      horizon.addColorStop(0.55, 'rgba(110, 36, 56, 0.1)');
      horizon.addColorStop(1, 'rgba(20, 18, 43, 0)');
      ctx.fillStyle = horizon;
      ctx.fillRect(0, 0, width, height);

      // Twinkling stars
      ctx.fillStyle = '#F6EEDC';
      for (const s of stars) {
        const alpha = reducedMotion
          ? 0.55
          : 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.7 + s.phase));
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (reducedMotion) {
        drawStaticStarburst(width * 0.22, height * 0.24, '#E3B25B', 42);
        drawStaticStarburst(width * 0.78, height * 0.22, '#DF6B7F', 38);
        drawStaticStarburst(width * 0.56, height * 0.16, '#3BB2A4', 30);
      } else {
        // Occasional firework spawning
        nextFireworkTimer -= dt;
        if (nextFireworkTimer <= 0) {
          spawnShell();
          nextFireworkTimer = 2.6 + Math.random() * 2.2;
        }

        // Update shells
        for (let i = shells.length - 1; i >= 0; i -= 1) {
          const sh = shells[i];
          sh.y += sh.vy * dt;
          ctx.strokeStyle = sh.color;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(sh.x, sh.y + 18);
          ctx.lineTo(sh.x, sh.y);
          ctx.stroke();

          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#FFF5D6';
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 2.2, 0, Math.PI * 2);
          ctx.fill();

          if (sh.y <= sh.targetY) {
            burstShell(sh);
            shells.splice(i, 1);
          }
        }
        ctx.globalAlpha = 1;

        // Update firework sparks
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const p = sparks[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          p.vy += 48 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      drawLanterns(time, dt);
      drawTownSilhouette(time);
      drawDiyaRows(time);
    };

    resize();
    renderFrame(0, 0);

    const onResize = () => {
      resize();
      if (reducedMotion) renderFrame(0, 0);
    };
    window.addEventListener('resize', onResize);

    if (reducedMotion || paused) {
      return () => {
        window.removeEventListener('resize', onResize);
      };
    }

    let lastTs = performance.now();
    const startLoop = () => {
      if (rafId || !isVisible || !isPageVisible) return;
      lastTs = performance.now();
      const tick = (now: number) => {
        if (!isVisible || !isPageVisible) {
          rafId = 0;
          return;
        }
        const dt = Math.min(Math.max((now - lastTs) / 1000, 0), 0.05);
        lastTs = now;
        renderFrame(now / 1000, dt);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    // Pause animation when hero canvas scrolls off screen
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((e) => e.isIntersecting);
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0.02 },
      );
      observer.observe(canvas);
    }

    const onVisibility = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible && isVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    startLoop();

    return () => {
      stopLoop();
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
