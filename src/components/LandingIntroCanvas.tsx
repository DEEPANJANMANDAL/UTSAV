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
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
}

const TOTAL_DURATION = 3.25;
const IGNITE_TIME = 1.04;
const MAX_PARTICLES = 128;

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

    const stars = Array.from({ length: 56 }, (_, i) => ({
      x: ((i * 79.3 + 11.7) % 100) / 100,
      y: ((i * 43.1 + 7.4) % 72) / 100,
      r: i % 4 === 0 ? 1.65 : 0.9 + (i % 3) * 0.28,
      phase: i * 1.17,
    }));

    const shells: IntroShell[] = [
      { launchTime: 1.06, burstTime: 1.58, xFrac: 0.24, targetYFrac: 0.26, color: '#F5C463', burstDone: false },
      { launchTime: 1.2, burstTime: 1.76, xFrac: 0.76, targetYFrac: 0.24, color: '#EA6D89', burstDone: false },
      { launchTime: 1.38, burstTime: 1.94, xFrac: 0.5, targetYFrac: 0.17, color: '#4CD1BD', burstDone: false },
      { launchTime: 1.62, burstTime: 2.18, xFrac: 0.36, targetYFrac: 0.2, color: '#FFE59E', burstDone: false },
    ];
    const particles: IntroParticle[] = [];

    const spawnBurst = (cx: number, cy: number, color: string) => {
      const outer = 20;
      const inner = 8;
      for (let i = 0; i < outer; i += 1) {
        if (particles.length >= MAX_PARTICLES) break;
        const angle = (Math.PI * 2 * i) / outer + (Math.random() - 0.5) * 0.18;
        const speed = 78 + Math.random() * 98;
        particles.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 14,
          life: 0,
          maxLife: 0.92 + Math.random() * 0.42,
          color,
          size: 1.7 + Math.random() * 1.7,
          gravity: 74,
        });
      }
      for (let i = 0; i < inner; i += 1) {
        if (particles.length >= MAX_PARTICLES) break;
        const angle = (Math.PI * 2 * i) / inner + 0.2;
        const speed = 34 + Math.random() * 34;
        particles.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 8,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.28,
          color: '#FFF9DF',
          size: 1.4 + Math.random() * 1.1,
          gravity: 54,
        });
      }
    };

    const spawnEmberSpark = (cx: number, cy: number, vxBias = 0, vyBias = -62) => {
      if (particles.length >= MAX_PARTICLES) return;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.15;
      const speed = 28 + Math.random() * 58;
      particles.push({
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: Math.cos(angle) * speed + vxBias,
        vy: Math.sin(angle) * speed + vyBias * 0.2,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.36,
        color: Math.random() > 0.4 ? '#FFD87D' : '#FF9A4D',
        size: 1.25 + Math.random() * 1.2,
        gravity: 34,
      });
    };

    const startTs = performance.now();
    let prevTs = startTs;
    let ignitionBurstDone = false;
    let sparkAcc = 0;

    const frame = (now: number) => {
      if (doneRef.current) return;
      const elapsed = (now - startTs) / 1000;
      const dt = Math.min(Math.max((now - prevTs) / 1000, 0), 0.05);
      prevTs = now;

      // Rich royal sapphire-plum night gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#070514');
      sky.addColorStop(0.54, '#131030');
      sky.addColorStop(1, '#261335');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Atmospheric jewel-tone center radiance
      const litElapsed = elapsed - IGNITE_TIME;
      const centerGlowAlpha = litElapsed > 0 ? Math.min(0.28, 0.1 + litElapsed * 0.18) : 0.08;
      const nebula = ctx.createRadialGradient(
        width * 0.5,
        height * 0.52,
        8,
        width * 0.5,
        height * 0.52,
        Math.max(width, height) * 0.46,
      );
      nebula.addColorStop(0, `rgba(243, 196, 104, ${centerGlowAlpha})`);
      nebula.addColorStop(0.45, 'rgba(128, 34, 68, 0.16)');
      nebula.addColorStop(1, 'rgba(12, 10, 28, 0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, width, height);

      // Crisp stars
      ctx.fillStyle = '#FFF7E2';
      for (const s of stars) {
        ctx.globalAlpha = 0.28 + 0.42 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + s.phase));
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const diyaX = width * 0.5;
      const diyaY = height * 0.58;

      // Tilted 3D celestial filigree mandala rings orbiting gently behind diya
      const ringRadius = Math.min(width, height) * 0.22;
      ctx.save();
      ctx.translate(diyaX, diyaY - 14);
      ctx.globalAlpha = litElapsed > 0 ? 0.36 : 0.16;
      ctx.strokeStyle = '#F3C468';
      ctx.lineWidth = 1.1;

      ctx.save();
      ctx.rotate(elapsed * 0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRadius, ringRadius * 0.34, 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRadius * 1.16, ringRadius * 0.42, -0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-elapsed * 0.14);
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // Beam arc from bottom-left sweeping into the brass diya
      const startX = width * 0.08;
      const startY = height * 0.74;
      const ctrlX = width * 0.28;
      const ctrlY = height * 0.32;

      const beamPoint = (u: number) => {
        const inv = 1 - u;
        return {
          x: inv * inv * startX + 2 * inv * u * ctrlX + u * u * diyaX,
          y: inv * inv * startY + 2 * inv * u * ctrlY + u * u * (diyaY - 14),
        };
      };

      const beamProgress = Math.min(1, elapsed / IGNITE_TIME);
      const beamAlpha =
        elapsed < IGNITE_TIME + 0.55
          ? Math.max(0, 1 - Math.max(0, elapsed - IGNITE_TIME) / 0.55)
          : 0;

      if (beamAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = beamAlpha;
        ctx.beginPath();
        const steps = 32;
        for (let i = 0; i <= steps; i += 1) {
          const u = (i / steps) * beamProgress;
          const pt = beamPoint(u);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = 'rgba(243, 196, 104, 0.58)';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = '#FFF7DB';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      if (elapsed <= IGNITE_TIME) {
        const eased = 1 - Math.pow(1 - beamProgress, 2);
        const head = beamPoint(eased);
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 38);
        glow.addColorStop(0, 'rgba(255, 248, 214, 0.98)');
        glow.addColorStop(0.35, 'rgba(245, 196, 99, 0.68)');
        glow.addColorStop(1, 'rgba(245, 196, 99, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 38, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 4.4, 0, Math.PI * 2);
        ctx.fill();

        sparkAcc += dt;
        if (sparkAcc > 0.04) {
          sparkAcc = 0;
          spawnEmberSpark(head.x, head.y, -15, 10);
        }
      }

      // Diya ignition flash, shockwave ring & rising diya sparks
      if (litElapsed > 0) {
        if (!ignitionBurstDone) {
          ignitionBurstDone = true;
          for (let i = 0; i < 14; i += 1) {
            spawnEmberSpark(diyaX, diyaY - 22, (Math.random() - 0.5) * 90, -85);
          }
        } else {
          sparkAcc += dt;
          if (sparkAcc > 0.09) {
            sparkAcc = 0;
            spawnEmberSpark(diyaX + (Math.random() - 0.5) * 8, diyaY - 34);
          }
        }

        if (litElapsed < 0.75) {
          const ringP = litElapsed / 0.75;
          ctx.save();
          ctx.strokeStyle = '#FCE19B';
          ctx.globalAlpha = (1 - ringP) * 0.65;
          ctx.lineWidth = 2.2 * (1 - ringP * 0.5);
          ctx.beginPath();
          ctx.ellipse(diyaX, diyaY - 14, 18 + ringP * 145, 10 + ringP * 92, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const bloomR = Math.min(280, 54 + litElapsed * 185);
        const bloomA = Math.max(0.2, 0.58 - litElapsed * 0.18);
        const aura = ctx.createRadialGradient(diyaX, diyaY - 16, 0, diyaX, diyaY - 16, bloomR);
        aura.addColorStop(0, `rgba(255, 238, 178, ${bloomA})`);
        aura.addColorStop(0.45, `rgba(243, 196, 104, ${bloomA * 0.44})`);
        aura.addColorStop(1, 'rgba(243, 196, 104, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(diyaX, diyaY - 16, bloomR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3D Sculpted Brass Diya & Pedestal
      ctx.save();
      ctx.translate(diyaX, diyaY);

      // Soft ground reflection shadow
      const floorGlow = ctx.createRadialGradient(0, 34, 2, 0, 34, 78);
      floorGlow.addColorStop(0, litElapsed > 0 ? 'rgba(243, 196, 104, 0.28)' : 'rgba(10, 8, 22, 0.55)');
      floorGlow.addColorStop(1, 'rgba(10, 8, 22, 0)');
      ctx.fillStyle = floorGlow;
      ctx.beginPath();
      ctx.ellipse(0, 34, 78, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass Pedestal Stem & Foot
      const pedGrad = ctx.createLinearGradient(-28, 24, 28, 38);
      pedGrad.addColorStop(0, '#5A3112');
      pedGrad.addColorStop(0.5, '#D89E4A');
      pedGrad.addColorStop(1, '#683A17');
      ctx.fillStyle = pedGrad;
      ctx.beginPath();
      ctx.moveTo(-12, 24);
      ctx.lineTo(12, 24);
      ctx.lineTo(26, 36);
      ctx.lineTo(-26, 36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F3C468';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 3D Metallic Shaded Diya Bowl
      const bowlGrad = ctx.createLinearGradient(-46, 0, 46, 26);
      bowlGrad.addColorStop(0, '#5C3112');
      bowlGrad.addColorStop(0.28, '#B87B32');
      bowlGrad.addColorStop(0.52, '#FFE099');
      bowlGrad.addColorStop(0.76, '#A86C26');
      bowlGrad.addColorStop(1, '#4C270E');
      ctx.fillStyle = bowlGrad;
      ctx.strokeStyle = '#F5CC75';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-46, 0);
      ctx.lineTo(46, 0);
      ctx.quadraticCurveTo(36, 26, 0, 28);
      ctx.quadraticCurveTo(-36, 26, -46, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Oil basin rim & specular oil sheen
      ctx.fillStyle = '#3F1F0D';
      ctx.beginPath();
      ctx.ellipse(0, 0, 46, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F5CC75';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (litElapsed > 0) {
        ctx.fillStyle = 'rgba(255, 224, 130, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Illuminated 3-layer flame after spark arrives
      if (litElapsed > 0) {
        const scale = Math.min(1, litElapsed / 0.2);
        const sway = Math.sin(elapsed * 11.5) * 1.5;
        ctx.save();
        ctx.translate(0, -4);
        ctx.scale(scale, scale);

        const outer = ctx.createLinearGradient(0, -54, 0, 4);
        outer.addColorStop(0, '#FFF5C9');
        outer.addColorStop(0.46, '#F7BC4E');
        outer.addColorStop(1, '#CA5220');
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.moveTo(sway, -54);
        ctx.quadraticCurveTo(22, -20, 0, 4);
        ctx.quadraticCurveTo(-22, -20, sway, -54);
        ctx.fill();

        ctx.fillStyle = '#FFFDF4';
        ctx.beginPath();
        ctx.moveTo(sway * 0.5, -31);
        ctx.quadraticCurveTo(10, -13, 0, 0);
        ctx.quadraticCurveTo(-10, -13, sway * 0.5, -31);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Embossed UTSAV title reveal above diya after ignition
      if (litElapsed > 0.28) {
        const titleAlpha = Math.min(1, (litElapsed - 0.28) / 0.48);
        const titleY = height * 0.35 - (1 - titleAlpha) * 8;
        ctx.save();
        ctx.globalAlpha = titleAlpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.round(Math.min(54, Math.max(34, width * 0.068)))}px "Cinzel", Georgia, serif`;
        const goldGrad = ctx.createLinearGradient(0, titleY - 26, 0, titleY + 26);
        goldGrad.addColorStop(0, '#FFF9E4');
        goldGrad.addColorStop(0.55, '#F5CE7A');
        goldGrad.addColorStop(1, '#C5892E');
        ctx.fillStyle = goldGrad;
        ctx.shadowColor = 'rgba(243, 196, 104, 0.42)';
        ctx.shadowBlur = 22;
        ctx.fillText('UTSAV', diyaX, titleY);

        ctx.shadowBlur = 0;
        ctx.font = '600 12px "Cinzel", Georgia, serif';
        ctx.fillStyle = '#F3C468';
        ctx.fillText('PATH OF LIGHT', diyaX, titleY + 34);
        ctx.restore();
      }

      // Rising firework shells
      for (const shell of shells) {
        if (elapsed >= shell.launchTime && elapsed < shell.burstTime) {
          const u = (elapsed - shell.launchTime) / (shell.burstTime - shell.launchTime);
          const eased = 1 - Math.pow(1 - u, 1.8);
          const sx = shell.xFrac * width;
          const sy = height * 0.88 - (height * 0.88 - shell.targetYFrac * height) * eased;

          ctx.strokeStyle = shell.color;
          ctx.globalAlpha = 0.62;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy + 28);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.fillStyle = '#FFF9E2';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (!shell.burstDone && elapsed >= shell.burstTime) {
          shell.burstDone = true;
          spawnBurst(shell.xFrac * width, shell.targetYFrac * height, shell.color);
        }
      }

      // Luminous streaked particles (fireworks + diya sparks)
      ctx.lineCap = 'round';
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.prevX = p.x;
        p.prevY = p.y;
        p.vy += p.gravity * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha * 0.65;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 1.3;
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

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
        backgroundColor: '#0A081A',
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
        className="absolute right-5 bottom-6 min-h-10 rounded-lg border px-5 py-2 text-xs font-semibold tracking-wider uppercase backdrop-blur-sm transition-colors sm:right-8 sm:bottom-8"
        style={{
          backgroundColor: 'rgba(14, 11, 32, 0.78)',
          borderColor: 'rgba(243, 196, 104, 0.44)',
          color: '#FFF6DE',
        }}
      >
        Skip
      </button>
    </div>
  );
}
