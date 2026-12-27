import { useEffect, useRef, useState } from 'react';

interface LandingIntroCanvasProps {
  onComplete: () => void;
}

interface IntroShell {
  launchTime: number;
  burstTime: number;
  xFrac: number;
  targetYFrac: number;
  color: string;
  burstDone: boolean;
}

interface IntroParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const TOTAL_DURATION = 3.1;
const IGNITE_TIME = 1.02;
const MAX_PARTICLES = 72;

export function LandingIntroCanvas({ onComplete }: LandingIntroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const [fading, setFading] = useState(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const onKeyDown = () => finish();
    window.addEventListener('keydown', onKeyDown, { once: true });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finish();
      return;
    }

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const shells: IntroShell[] = [
      { launchTime: 1.08, burstTime: 1.62, xFrac: 0.28, targetYFrac: 0.26, color: '#E3B25B', burstDone: false },
      { launchTime: 1.24, burstTime: 1.82, xFrac: 0.72, targetYFrac: 0.23, color: '#DF6B7F', burstDone: false },
      { launchTime: 1.46, burstTime: 2.02, xFrac: 0.52, targetYFrac: 0.18, color: '#3BB2A4', burstDone: false },
    ];
    const particles: IntroParticle[] = [];

    const spawnBurst = (cx: number, cy: number, color: string) => {
      const count = 22;
      for (let i = 0; i < count; i += 1) {
        if (particles.length >= MAX_PARTICLES) break;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 55 + Math.random() * 105;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          life: 0,
          maxLife: 0.85 + Math.random() * 0.4,
          color,
          size: 1.6 + Math.random() * 1.8,
        });
      }
    };

    const startTs = performance.now();
    let prevTs = startTs;

    const frame = (now: number) => {
      if (doneRef.current) return;
      const elapsed = (now - startTs) / 1000;
      const dt = Math.min(Math.max((now - prevTs) / 1000, 0), 0.05);
      prevTs = now;

      // Deep indigo background
      ctx.fillStyle = '#14122B';
      ctx.fillRect(0, 0, width, height);

      const diyaX = width * 0.5;
      const diyaY = height * 0.56;
      const startX = width * 0.08;
      const startY = height * 0.72;
      const ctrlX = width * 0.28;
      const ctrlY = height * 0.34;

      const beamPoint = (u: number) => {
        const inv = 1 - u;
        return {
          x: inv * inv * startX + 2 * inv * u * ctrlX + u * u * diyaX,
          y: inv * inv * startY + 2 * inv * u * ctrlY + u * u * (diyaY - 12),
        };
      };

      // Subtle beam path guiding spark to diya
      const beamProgress = Math.min(1, elapsed / IGNITE_TIME);
      const beamAlpha = elapsed < IGNITE_TIME + 0.5 ? Math.max(0, 1 - Math.max(0, elapsed - IGNITE_TIME) / 0.5) : 0;

      if (beamAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = beamAlpha;
        ctx.beginPath();
        const steps = 28;
        for (let i = 0; i <= steps; i += 1) {
          const u = (i / steps) * beamProgress;
          const pt = beamPoint(u);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = 'rgba(227, 178, 91, 0.55)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = '#FFF3C9';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // Travelling spark dot
      if (elapsed <= IGNITE_TIME) {
        const eased = 1 - Math.pow(1 - beamProgress, 2);
        const head = beamPoint(eased);
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 32);
        glow.addColorStop(0, 'rgba(255, 246, 208, 0.95)');
        glow.addColorStop(0.35, 'rgba(227, 178, 91, 0.65)');
        glow.addColorStop(1, 'rgba(227, 178, 91, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Diya ignition flash & bloom
      const litElapsed = elapsed - IGNITE_TIME;
      if (litElapsed > 0) {
        const bloomR = Math.min(260, 48 + litElapsed * 170);
        const bloomA = Math.max(0.18, 0.52 - litElapsed * 0.2);
        const aura = ctx.createRadialGradient(diyaX, diyaY - 12, 0, diyaX, diyaY - 12, bloomR);
        aura.addColorStop(0, `rgba(255, 232, 165, ${bloomA})`);
        aura.addColorStop(0.45, `rgba(227, 178, 91, ${bloomA * 0.42})`);
        aura.addColorStop(1, 'rgba(227, 178, 91, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(diyaX, diyaY - 12, bloomR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Brass diya bowl at center
      ctx.save();
      ctx.translate(diyaX, diyaY);
      ctx.fillStyle = '#8F5820';
      ctx.strokeStyle = '#E3B25B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(40, 0);
      ctx.quadraticCurveTo(32, 24, 0, 26);
      ctx.quadraticCurveTo(-32, 24, -40, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4A2411';
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lit flame after spark arrives
      if (litElapsed > 0) {
        const scale = Math.min(1, litElapsed / 0.22);
        const sway = Math.sin(elapsed * 11) * 1.4;
        ctx.save();
        ctx.translate(0, -4);
        ctx.scale(scale, scale);

        const outer = ctx.createLinearGradient(0, -48, 0, 4);
        outer.addColorStop(0, '#FFF1BE');
        outer.addColorStop(0.5, '#F5B547');
        outer.addColorStop(1, '#CE5A24');
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.moveTo(sway, -48);
        ctx.quadraticCurveTo(20, -18, 0, 4);
        ctx.quadraticCurveTo(-20, -18, sway, -48);
        ctx.fill();

        ctx.fillStyle = '#FFFDF2';
        ctx.beginPath();
        ctx.moveTo(sway * 0.5, -28);
        ctx.quadraticCurveTo(9, -12, 0, 0);
        ctx.quadraticCurveTo(-9, -12, sway * 0.5, -28);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Rising firework shells
      for (const shell of shells) {
        if (elapsed >= shell.launchTime && elapsed < shell.burstTime) {
          const u = (elapsed - shell.launchTime) / (shell.burstTime - shell.launchTime);
          const eased = 1 - Math.pow(1 - u, 1.8);
          const sx = shell.xFrac * width;
          const sy = height * 0.88 - (height * 0.88 - shell.targetYFrac * height) * eased;

          ctx.strokeStyle = shell.color;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy + 26);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.fillStyle = '#FFF7DE';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (!shell.burstDone && elapsed >= shell.burstTime) {
          shell.burstDone = true;
          spawnBurst(shell.xFrac * width, shell.targetYFrac * height, shell.color);
        }
      }

      // Firework spark particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 68 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (elapsed >= TOTAL_DURATION - 0.55 && !fading) {
        setFading(true);
      }

      if (elapsed >= TOTAL_DURATION) {
        finish();
        return;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      data-testid="landing-intro"
      role="presentation"
      onClick={finish}
      className="fixed inset-0 z-50 cursor-pointer select-none transition-opacity duration-500"
      style={{
        backgroundColor: '#14122B',
        opacity: fading ? 0 : 1,
        pointerEvents: fading ? 'none' : 'auto',
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <button
        type="button"
        aria-label="Skip opening animation"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
        className="absolute right-5 bottom-6 rounded-lg border px-4 py-2 text-xs font-medium tracking-wide transition-colors active:scale-95 sm:right-8 sm:bottom-8"
        style={{
          backgroundColor: 'rgba(20, 18, 43, 0.72)',
          borderColor: 'rgba(227, 178, 91, 0.35)',
          color: '#F6EEDC',
        }}
      >
        Skip
      </button>
    </div>
  );
}
