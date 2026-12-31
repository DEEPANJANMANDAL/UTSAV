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

interface AmbientSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  isSnow: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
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

const FIREWORK_COLORS = ['#F5C463', '#EA6D89', '#4CD1BD', '#FFE7A3'] as const;
const MAX_SPARKS = 96;
const MAX_SHELLS = 3;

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
    let ambientSparks: AmbientSpark[] = [];
    const shells: FireworkShell[] = [];
    const sparks: FireworkSpark[] = [];
    let nextFireworkTimer = 1.2;
    let colorCursor = 0;

    const seedScene = () => {
      const compact = width < 640;
      const starCount = compact ? 48 : 84;
      stars = Array.from({ length: starCount }, (_, i) => ({
        x: ((i * 73.13 + 17.5) % 100) / 100,
        y: ((i * 41.7 + 9.2) % 66) / 100,
        r: i % 5 === 0 ? 1.7 : 0.9 + (i % 3) * 0.25,
        phase: i * 1.13,
      }));

      const lanternCount = compact ? 8 : 13;
      lanterns = Array.from({ length: lanternCount }, (_, i) => ({
        x: ((i * 0.145 + 0.08) % 0.9) + 0.05,
        y: 0.14 + ((i * 0.23) % 0.64),
        size: compact ? 8.5 + (i % 3) * 2.5 : 10.5 + (i % 4) * 2.8,
        speed: 0.011 + (i % 4) * 0.003,
        swayOffset: i * 1.9,
      }));

      const dustCount = compact ? 22 : 36;
      ambientSparks = Array.from({ length: dustCount }, (_, i) => {
        const isSnow = i % 3 === 0;
        return {
          x: ((i * 37.9 + 9.1) % 100) / 100,
          y: isSnow ? ((i * 29.3) % 78) / 100 : 0.72 + ((i * 19.7) % 28) / 100,
          vx: (Math.sin(i * 1.7) * 0.008),
          vy: isSnow ? 0.018 + (i % 3) * 0.006 : -(0.025 + (i % 4) * 0.007),
          r: isSnow ? 1.6 + (i % 2) * 0.7 : 1.1 + (i % 3) * 0.45,
          phase: i * 1.37,
          isSnow,
        };
      });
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

    const drawCelestialRings = (time: number) => {
      const cx = width * 0.5;
      const cy = height * 0.44;
      const rad = Math.min(width, height) * 0.34;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(243, 196, 104, 0.14)';
      ctx.lineWidth = 1.1;

      const rotA = reducedMotion ? 0.2 : time * 0.06;
      ctx.save();
      ctx.rotate(rotA);
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, rad * 0.34, 0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 1.12, rad * 0.38, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(reducedMotion ? 0 : -time * 0.03);
      ctx.setLineDash([2, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    const drawTownSilhouette = (time: number) => {
      const baseH = height;
      const farY = height * 0.785;
      const nearY = height * 0.855;

      // Far royal indigo palace ridge
      ctx.fillStyle = '#110D29';
      ctx.beginPath();
      ctx.moveTo(0, baseH);
      const step = width < 640 ? 48 : 68;
      let idx = 0;
      for (let x = 0; x <= width + step; x += step) {
        const h = 30 + ((idx * 37) % 52);
        const topY = farY - h;
        ctx.lineTo(x, topY);
        if (idx % 4 === 1) {
          ctx.quadraticCurveTo(x + step * 0.5, topY - 28, x + step, topY);
        } else {
          ctx.lineTo(x + step * 0.92, topY);
        }
        idx += 1;
      }
      ctx.lineTo(width, baseH);
      ctx.closePath();
      ctx.fill();

      // Near dark velvet rooftop parapet
      ctx.fillStyle = '#090719';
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

      // Warm golden haveli windows
      ctx.fillStyle = 'rgba(245, 196, 99, 0.62)';
      const winCount = width < 640 ? 12 : 22;
      for (let i = 0; i < winCount; i += 1) {
        const wx = ((i + 0.4) / winCount) * width;
        const wy = nearY - 8 + (i % 3) * 11;
        const twinkle = reducedMotion ? 0.65 : 0.46 + 0.28 * Math.sin(time * 1.5 + i * 2.1);
        ctx.globalAlpha = twinkle;
        ctx.fillRect(wx, wy, 4.2, 6.5);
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
            : 0.9 + 0.14 * Math.sin(time * 5.4 + i * 1.9);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(x, y);
          ctx.scale(scale, scale);

          const g = ctx.createRadialGradient(0, -6, 0, 0, -6, 25 * flicker);
          g.addColorStop(0, 'rgba(255, 228, 152, 0.5)');
          g.addColorStop(0.5, 'rgba(243, 196, 104, 0.18)');
          g.addColorStop(1, 'rgba(243, 196, 104, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, -6, 25 * flicker, 0, Math.PI * 2);
          ctx.fill();

          // 3D brass shaded tiny diya bowl
          const bGrad = ctx.createLinearGradient(-7.5, 0, 7.5, 6);
          bGrad.addColorStop(0, '#5A2C13');
          bGrad.addColorStop(0.5, '#D49444');
          bGrad.addColorStop(1, '#4C240E');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.moveTo(-7.5, 0);
          ctx.lineTo(7.5, 0);
          ctx.quadraticCurveTo(5.2, 5.4, 0, 5.8);
          ctx.quadraticCurveTo(-5.2, 5.4, -7.5, 0);
          ctx.closePath();
          ctx.fill();

          const fH = 10.2 * flicker;
          ctx.fillStyle = '#F5BA4B';
          ctx.beginPath();
          ctx.moveTo(0, -fH);
          ctx.quadraticCurveTo(4.4, -3, 0, 0.5);
          ctx.quadraticCurveTo(-4.4, -3, 0, -fH);
          ctx.fill();

          ctx.fillStyle = '#FFF8DB';
          ctx.beginPath();
          ctx.arc(0, -2.8, 1.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      };

      drawRow(backCount, height * 0.905, compact ? 0.85 : 0.95, 0.74);
      drawRow(frontCount, height * 0.955, compact ? 1.0 : 1.15, 0.98);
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

        // Volumetric halo glow
        const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, l.size * 3.4);
        halo.addColorStop(0, 'rgba(255, 218, 138, 0.36)');
        halo.addColorStop(0.5, 'rgba(243, 196, 104, 0.12)');
        halo.addColorStop(1, 'rgba(243, 196, 104, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, ly, l.size * 3.4, 0, Math.PI * 2);
        ctx.fill();

        // 3D cylindrical shaded silk lantern
        const lGrad = ctx.createLinearGradient(
          lx - l.size * 0.5,
          ly,
          lx + l.size * 0.5,
          ly,
        );
        lGrad.addColorStop(0, 'rgba(184, 106, 36, 0.92)');
        lGrad.addColorStop(0.45, 'rgba(255, 221, 146, 0.96)');
        lGrad.addColorStop(1, 'rgba(196, 120, 44, 0.88)');

        ctx.fillStyle = lGrad;
        ctx.beginPath();
        ctx.roundRect(lx - l.size * 0.5, ly - l.size * 0.68, l.size, l.size * 1.3, 4);
        ctx.fill();

        // Bright flame core inside bottom opening
        ctx.fillStyle = '#FFF9DF';
        ctx.beginPath();
        ctx.arc(lx, ly + l.size * 0.25, l.size * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawAmbientSparksAndSnow = (time: number, dt: number) => {
      for (let i = 0; i < ambientSparks.length; i += 1) {
        const s = ambientSparks[i];
        if (!reducedMotion) {
          s.x += (s.vx + Math.sin(time * 1.1 + s.phase) * 0.004) * dt;
          s.y += s.vy * dt;
          if (s.isSnow && s.y > 0.88) {
            s.y = -0.02;
            s.x = ((i * 53.7 + time * 17) % 100) / 100;
          } else if (!s.isSnow && s.y < 0.32) {
            s.y = 0.97;
            s.x = ((i * 41.3 + time * 13) % 100) / 100;
          }
          if (s.x < 0) s.x += 1;
          if (s.x > 1) s.x -= 1;
        }

        const px = s.x * width;
        const py = s.y * height;
        const twinkle = reducedMotion ? 0.55 : 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(time * 3.1 + s.phase));

        if (s.isSnow) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(reducedMotion ? i * 0.5 : time * 0.5 + s.phase);
          ctx.strokeStyle = '#DCEEFF';
          ctx.globalAlpha = twinkle * 0.55;
          ctx.lineWidth = 1;
          for (let arm = 0; arm < 3; arm += 1) {
            const a = (Math.PI / 3) * arm;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(a) * s.r * 1.4, -Math.sin(a) * s.r * 1.4);
            ctx.lineTo(Math.cos(a) * s.r * 1.4, Math.sin(a) * s.r * 1.4);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.globalAlpha = twinkle * 0.85;
          ctx.fillStyle = '#FFD982';
          ctx.beginPath();
          ctx.arc(px, py, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawStaticStarburst = (cx: number, cy: number, color: string, radius: number) => {
      ctx.save();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.45);
      g.addColorStop(0, `${color}66`);
      g.addColorStop(1, `${color}00`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      const rays = 14;
      for (let i = 0; i < rays; i += 1) {
        const a = (Math.PI * 2 * i) / rays;
        ctx.globalAlpha = 0.58;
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
        x: (0.12 + Math.random() * 0.76) * width,
        y: height * 0.8,
        targetY: (0.12 + Math.random() * 0.28) * height,
        vy: -(220 + Math.random() * 75),
        color,
      });
    };

    const burstShell = (shell: FireworkShell) => {
      const outer = width < 640 ? 18 : 26;
      for (let i = 0; i < outer; i += 1) {
        if (sparks.length >= MAX_SPARKS) break;
        const angle = (Math.PI * 2 * i) / outer + (Math.random() - 0.5) * 0.2;
        const speed = 52 + Math.random() * 92;
        sparks.push({
          x: shell.x,
          y: shell.targetY,
          prevX: shell.x,
          prevY: shell.targetY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.5,
          color: shell.color,
          size: 1.5 + Math.random() * 1.5,
        });
      }
    };

    const renderFrame = (time: number, dt: number) => {
      // Rich royal sapphire-plum night sky
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#070514');
      sky.addColorStop(0.54, '#131030');
      sky.addColorStop(1, '#261335');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Luminous crescent moon halo in upper right quadrant
      const moonX = width * 0.82;
      const moonY = height * 0.16;
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 90);
      moonHalo.addColorStop(0, 'rgba(255, 245, 206, 0.26)');
      moonHalo.addColorStop(0.45, 'rgba(243, 196, 104, 0.08)');
      moonHalo.addColorStop(1, 'rgba(19, 16, 48, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 90, 0, Math.PI * 2);
      ctx.fill();

      // Warm horizon jewel glow behind havelis
      const horizon = ctx.createRadialGradient(
        width * 0.5,
        height * 0.88,
        0,
        width * 0.5,
        height * 0.88,
        Math.max(width, height) * 0.58,
      );
      horizon.addColorStop(0, 'rgba(243, 196, 104, 0.17)');
      horizon.addColorStop(0.52, 'rgba(130, 32, 62, 0.14)');
      horizon.addColorStop(1, 'rgba(19, 16, 48, 0)');
      ctx.fillStyle = horizon;
      ctx.fillRect(0, 0, width, height);

      drawCelestialRings(time);

      // Twinkling stars
      ctx.fillStyle = '#FFF7E2';
      for (const s of stars) {
        const alpha = reducedMotion
          ? 0.55
          : 0.35 + 0.42 * (0.5 + 0.5 * Math.sin(time * 1.7 + s.phase));
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (reducedMotion) {
        drawStaticStarburst(width * 0.22, height * 0.24, '#F5C463', 44);
        drawStaticStarburst(width * 0.78, height * 0.22, '#EA6D89', 38);
        drawStaticStarburst(width * 0.54, height * 0.16, '#4CD1BD', 32);
      } else {
        nextFireworkTimer -= dt;
        if (nextFireworkTimer <= 0) {
          spawnShell();
          nextFireworkTimer = 2.1 + Math.random() * 1.9;
        }

        for (let i = shells.length - 1; i >= 0; i -= 1) {
          const sh = shells[i];
          sh.y += sh.vy * dt;
          ctx.strokeStyle = sh.color;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sh.x, sh.y + 20);
          ctx.lineTo(sh.x, sh.y);
          ctx.stroke();

          ctx.globalAlpha = 0.98;
          ctx.fillStyle = '#FFF7DE';
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 2.3, 0, Math.PI * 2);
          ctx.fill();

          if (sh.y <= sh.targetY) {
            burstShell(sh);
            shells.splice(i, 1);
          }
        }
        ctx.globalAlpha = 1;

        ctx.lineCap = 'round';
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const p = sparks[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          p.prevX = p.x;
          p.prevY = p.y;
          p.vy += 52 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.globalAlpha = alpha * 0.58;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 1.3;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.globalAlpha = alpha * 0.95;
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
      drawAmbientSparksAndSnow(time, dt);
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
