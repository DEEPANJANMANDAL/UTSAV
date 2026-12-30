import { computeLayerShift, type ParallaxOffset } from './parallax';

function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  glowColor: string,
  fillColor: string,
): void {
  const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawNightStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shift: ParallaxOffset,
  time: number,
  reducedMotion: boolean,
  color: string,
  count: number,
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const sx = ((i * 97.3 + 19) % 100) / 100;
    const sy = ((i * 53.7 + 11) % 58) / 100;
    const x = sx * (width + 60) - 30 + shift.x;
    const y = sy * height + shift.y;
    const twinkle = reducedMotion
      ? 0.7
      : 0.35 + 0.65 * Math.abs(Math.sin(time * (1.1 + (i % 4) * 0.35) + i));
    const r = i % 5 === 0 ? 1.8 : 1.1;
    ctx.globalAlpha = twinkle * 0.72;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFireworkBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  maxRadius: number,
  color: string,
  secondaryColor: string,
  phase: number,
  spokes = 14,
  willow = false,
): void {
  const p = phase % 1;
  const expand = 0.25 + 0.75 * Math.sin((p * Math.PI) / 2);
  const fade = p < 0.72 ? 0.55 : Math.max(0, 0.55 * (1 - (p - 0.72) / 0.28));
  if (fade <= 0.02) return;

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < spokes; i += 1) {
    const angle = (i / spokes) * Math.PI * 2;
    const rOuter = maxRadius * expand;
    const rInner = rOuter * (willow ? 0.32 : 0.48);
    const x1 = Math.cos(angle) * rInner;
    const y1 = Math.sin(angle) * rInner;
    const x2 = Math.cos(angle) * rOuter;
    const y2 = Math.sin(angle) * rOuter + (willow ? expand * 14 : 0);

    ctx.strokeStyle = i % 2 === 0 ? color : secondaryColor;
    ctx.globalAlpha = fade;
    ctx.lineWidth = willow ? 1.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = '#FFFDF5';
    ctx.globalAlpha = fade * 0.9;
    ctx.beginPath();
    ctx.arc(x2, y2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAnarFountain(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  height: number,
  color: string,
  time: number,
  reducedMotion: boolean,
): void {
  ctx.save();
  const sparks = 14;
  for (let i = 0; i < sparks; i += 1) {
    const t = reducedMotion ? (i / sparks) : ((time * 0.9 + i / sparks) % 1);
    const spread = ((i % 5) - 2) * 8 * t;
    const sx = bx + spread;
    const sy = by - height * Math.sin(t * Math.PI * 0.5);
    const alpha = Math.max(0, 1 - t) * 0.68;
    ctx.fillStyle = i % 3 === 0 ? '#FFFDF0' : color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.6 + (1 - t) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const DIWALI_STAGE_SKIES: readonly { mid: string; low: string; fwA: string; fwB: string }[] = [
  { mid: 'rgba(224, 109, 59, 1)', low: 'rgba(245, 178, 52, 1)', fwA: '#FFD166', fwB: '#F472B6' },
  { mid: 'rgba(182, 58, 92, 1)', low: 'rgba(244, 132, 76, 1)', fwA: '#FDE68A', fwB: '#38BDF8' },
  { mid: 'rgba(66, 78, 152, 1)', low: 'rgba(232, 154, 68, 1)', fwA: '#FACC15', fwB: '#34D399' },
  { mid: 'rgba(130, 56, 128, 1)', low: 'rgba(245, 166, 80, 1)', fwA: '#FB7185', fwB: '#FDE047' },
  { mid: 'rgba(42, 108, 104, 1)', low: 'rgba(238, 170, 62, 1)', fwA: '#5EEAD4', fwB: '#FBBF24' },
  { mid: 'rgba(154, 48, 56, 1)', low: 'rgba(253, 210, 108, 1)', fwA: '#FDE047', fwB: '#F43F5E' },
];

/**
 * Diwali world parallax scene with per-stage fireworks, sparklers, river diyas,
 * and sky tint shifts across all 18 stages.
 */
export function drawDiwaliRooftopsParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  illumination: number,
  time: number,
  reducedMotion: boolean,
  parallax: ParallaxOffset,
  showBoard: boolean,
  stageNumber = 1,
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const stageIdx = Math.max(0, stageNumber - 1);
  const skyMood = DIWALI_STAGE_SKIES[stageIdx % DIWALI_STAGE_SKIES.length];
  const celebrationMode = stageIdx % 6;

  const skyShift = computeLayerShift(parallax, 0.09, 24, 8);
  const farShift = computeLayerShift(parallax, 0.24, 28, 10);
  const midShift = computeLayerShift(parallax, 0.52, 34, 12);
  const nearShift = computeLayerShift(parallax, 0.88, 42, 14);
  const baseLine = showBoard ? height : height - 132;

  ctx.save();

  // Layer 0: Stage-tuned twilight sky wash brightening as diyas light up
  const skyWash = ctx.createLinearGradient(0, height * 0.1, 0, height);
  skyWash.addColorStop(0, 'rgba(245, 158, 11, 0)');
  skyWash.addColorStop(
    0.48,
    skyMood.mid.replace(', 1)', `, ${(0.08 + glow * 0.16).toFixed(3)})`),
  );
  skyWash.addColorStop(
    0.82,
    skyMood.low.replace(', 1)', `, ${(0.12 + glow * 0.26).toFixed(3)})`),
  );
  skyWash.addColorStop(1, `rgba(253, 224, 136, ${(0.14 + glow * 0.34).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.1, width, height * 0.9);

  drawNightStars(
    ctx,
    width,
    height,
    skyShift,
    time,
    reducedMotion,
    '#FFE8B6',
    26 + (stageIdx % 4) * 5,
  );

  // Moon moves gently across left/right horizon depending on stage
  const moonLeft = stageIdx % 2 === 1;
  const moonX = (moonLeft ? width * 0.18 : width * 0.82) + skyShift.x;
  const moonY = Math.max(82, height * (0.14 + (stageIdx % 3) * 0.03)) + skyShift.y;
  drawCrescentMoon(
    ctx,
    moonX,
    moonY,
    Math.min(20, Math.max(13, width * 0.036)),
    `rgba(255, 214, 130, ${(0.22 + glow * 0.16).toFixed(3)})`,
    'rgba(255, 240, 200, 0.78)',
  );

  // Per-stage Firework / Celebration layer in outer sky corners (keeps board area calm)
  if (showBoard) {
    const fwPhaseA = reducedMotion ? 0.45 : time * 0.28 + stageIdx * 0.17;
    const fwPhaseB = reducedMotion ? 0.62 : time * 0.24 + stageIdx * 0.33 + 0.5;
    if (celebrationMode === 2 || celebrationMode === 5 || stageNumber >= 10) {
      drawFireworkBurst(
        ctx,
        width * 0.14 + skyShift.x,
        height * 0.22 + skyShift.y,
        Math.min(46, width * 0.11),
        skyMood.fwA,
        skyMood.fwB,
        fwPhaseA,
        celebrationMode === 5 ? 18 : 14,
        celebrationMode === 5,
      );
      drawFireworkBurst(
        ctx,
        width * 0.86 + skyShift.x,
        height * 0.26 + skyShift.y,
        Math.min(52, width * 0.12),
        skyMood.fwB,
        skyMood.fwA,
        fwPhaseB,
        16,
        celebrationMode === 5,
      );
    }
    if (celebrationMode === 0 || celebrationMode === 4 || stageNumber >= 15) {
      // Sparkler Phuljhadi / Anar cones from flanking rooftops
      drawAnarFountain(
        ctx,
        width * 0.11 + nearShift.x * 0.4,
        height - 60,
        height * 0.16,
        skyMood.fwA,
        time,
        reducedMotion,
      );
      drawAnarFountain(
        ctx,
        width * 0.89 + nearShift.x * 0.4,
        height - 60,
        height * 0.15,
        skyMood.fwB,
        time + 0.4,
        reducedMotion,
      );
    }
    if (celebrationMode === 1 || stageNumber % 5 === 0) {
      // Spinning Chakri pinwheel glints on lower rooftop corners
      for (const cxPos of [width * 0.16, width * 0.84]) {
        const cyPos = height - 86;
        ctx.save();
        ctx.translate(cxPos + nearShift.x * 0.5, cyPos);
        ctx.rotate(reducedMotion ? 0 : time * 4.5);
        for (let k = 0; k < 6; k += 1) {
          ctx.rotate(Math.PI / 3);
          ctx.strokeStyle = k % 2 === 0 ? skyMood.fwA : '#FFF7D6';
          ctx.globalAlpha = 0.35 + glow * 0.35;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(2, 0);
          ctx.quadraticCurveTo(10, 6, 16, 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Softly ascending golden sky lanterns (kandils) — denser on sky-lantern stages
  const lanternCount =
    celebrationMode === 4 || stageNumber >= 12
      ? width > 700
        ? 11
        : 8
      : width > 700
        ? 7
        : 5;
  for (let i = 0; i < lanternCount; i += 1) {
    const frac = (i + 0.5) / lanternCount;
    const sway = reducedMotion ? 0 : Math.sin(time * 0.65 + i * 2.1 + stageIdx) * 10;
    const driftY = reducedMotion
      ? 0
      : (time * (6 + (i % 3) * 2.5) + i * 54 + stageIdx * 19) % (height * 0.58);
    const lx = frac * width + sway + farShift.x * 0.8;
    const ly = height * 0.7 - driftY + farShift.y;
    if (ly < 60 || ly > height * 0.8) continue;

    const lr = 4.2 + (i % 2) * 1.4;
    const lh = ctx.createRadialGradient(lx, ly, 1, lx, ly, lr * 3.2);
    lh.addColorStop(0, `rgba(255, 224, 140, ${(0.34 + glow * 0.28).toFixed(3)})`);
    lh.addColorStop(1, 'rgba(245, 166, 35, 0)');
    ctx.fillStyle = lh;
    ctx.beginPath();
    ctx.arc(lx, ly, lr * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = celebrationMode === 4 && i % 2 === 0 ? skyMood.fwB : `rgba(255, 202, 102, ${(0.58 + glow * 0.3).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(lx - lr * 0.65, ly - lr, lr * 1.3, lr * 1.85, 2);
    ctx.fill();
  }

  // Layer 1: Distant palaces, temple shikhara spires & chhatri domes
  const farUnitW = Math.max(280, Math.min(420, width * 0.9));
  const farCopies = Math.ceil(width / farUnitW) + 2;
  const farBaseX = -farUnitW + ((farShift.x + stageIdx * 43) % farUnitW);

  ctx.fillStyle = glow > 0.45 ? '#2C1717' : '#1E1115';
  for (let c = 0; c < farCopies; c += 1) {
    const ox = farBaseX + c * farUnitW;
    const s = farUnitW / 380;
    const fy = baseLine + 12 + farShift.y;

    ctx.beginPath();
    ctx.moveTo(ox, height);
    ctx.lineTo(ox, fy - 110 * s);
    ctx.lineTo(ox + 56 * s, fy - 110 * s);
    ctx.lineTo(ox + 64 * s, fy - 138 * s);
    ctx.quadraticCurveTo(ox + 82 * s, fy - 178 * s, ox + 100 * s, fy - 138 * s);
    ctx.lineTo(ox + 108 * s, fy - 102 * s);
    ctx.lineTo(ox + 168 * s, fy - 102 * s);
    ctx.arc(ox + 206 * s, fy - 104 * s, 32 * s, Math.PI, 0, false);
    ctx.lineTo(ox + 244 * s, fy - 96 * s);
    ctx.lineTo(ox + 292 * s, fy - 96 * s);
    ctx.lineTo(ox + 296 * s, fy - 122 * s);
    ctx.quadraticCurveTo(ox + 318 * s, fy - 150 * s, ox + 340 * s, fy - 122 * s);
    ctx.lineTo(ox + 344 * s, fy - 96 * s);
    ctx.lineTo(ox + farUnitW, fy - 96 * s);
    ctx.lineTo(ox + farUnitW, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 214, 128, ${(0.24 + glow * 0.5).toFixed(3)})`;
    const finials: Array<[number, number, number]> = [
      [82, 160, 2.4],
      [206, 139, 2.6],
      [318, 138, 2.2],
    ];
    for (const [fx, fdy, fr] of finials) {
      ctx.beginPath();
      ctx.arc(ox + fx * s, fy - fdy * s, fr * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = glow > 0.45 ? '#2C1717' : '#1E1115';
  }

  // Optional glowing Ghat riverband reflection on stages 4, 10, 16
  if (celebrationMode === 3) {
    const riverY = height - 74 + midShift.y * 0.4;
    ctx.fillStyle = `rgba(245, 178, 52, ${(0.08 + glow * 0.14).toFixed(3)})`;
    ctx.fillRect(0, riverY, width, 14);
    for (let r = 0; r < 9; r += 1) {
      const rx = ((r + 0.5) / 9) * width + Math.sin(time + r) * 8;
      ctx.fillStyle = `rgba(255, 234, 170, ${(0.3 + glow * 0.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(rx, riverY + 6, 7, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Layer 2: Mid-ground terraced rooftops with jharokha balconies & glowing arched windows
  const midUnitW = Math.max(260, Math.min(380, width * 0.85));
  const midCopies = Math.ceil(width / midUnitW) + 2;
  const midBaseX = -midUnitW + ((midShift.x + stageIdx * 29) % midUnitW);

  for (let c = 0; c < midCopies; c += 1) {
    const ox = midBaseX + c * midUnitW;
    const s = midUnitW / 340;
    const my = baseLine + 16 + midShift.y;

    ctx.fillStyle = '#180E12';
    ctx.fillRect(ox + 6 * s, my - 96 * s, 84 * s, height - (my - 96 * s));
    ctx.fillRect(ox + 98 * s, my - 72 * s, 102 * s, height - (my - 72 * s));
    ctx.fillRect(ox + 208 * s, my - 108 * s, 86 * s, height - (my - 108 * s));
    ctx.fillRect(ox + 300 * s, my - 80 * s, 46 * s, height - (my - 80 * s));

    ctx.fillStyle = `rgba(245, 185, 86, ${(0.14 + glow * 0.36).toFixed(3)})`;
    ctx.fillRect(ox + 6 * s, my - 96 * s, 84 * s, 2);
    ctx.fillRect(ox + 98 * s, my - 72 * s, 102 * s, 2);
    ctx.fillRect(ox + 208 * s, my - 108 * s, 86 * s, 2);
    ctx.fillRect(ox + 300 * s, my - 80 * s, 46 * s, 2);

    const wins: Array<[number, number]> = [
      [22, 82],
      [44, 82],
      [66, 82],
      [116, 58],
      [142, 58],
      [168, 58],
      [224, 92],
      [248, 92],
      [272, 92],
      [314, 66],
    ];
    for (let i = 0; i < wins.length; i += 1) {
      const [wx, wy] = wins[i];
      const twinkle = reducedMotion ? 1 : 0.86 + Math.sin(time * 2.8 + i * 1.4 + c) * 0.14;
      const alpha = (0.14 + glow * 0.78) * twinkle;
      ctx.fillStyle =
        glow > 0.35
          ? `rgba(255, 224, 138, ${alpha.toFixed(3)})`
          : `rgba(245, 166, 35, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(ox + wx * s, my - wy * s, 9 * s, 14 * s, [5 * s, 5 * s, 1, 1]);
      ctx.fill();
    }

    ctx.strokeStyle = `rgba(245, 158, 11, ${(0.22 + glow * 0.35).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox + 88 * s, my - 92 * s);
    ctx.quadraticCurveTo(ox + 148 * s, my - 72 * s, ox + 208 * s, my - 102 * s);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 206, 98, ${(0.24 + glow * 0.65).toFixed(3)})`;
    for (let t = 1; t < 7; t += 1) {
      const u = t / 7;
      const gx =
        (1 - u) * (1 - u) * (ox + 88 * s) +
        2 * (1 - u) * u * (ox + 148 * s) +
        u * u * (ox + 208 * s);
      const gy =
        (1 - u) * (1 - u) * (my - 92 * s) +
        2 * (1 - u) * u * (my - 72 * s) +
        u * u * (my - 102 * s);
      ctx.beginPath();
      ctx.arc(gx, gy, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Layer 3: Near foreground parapet rooftops lined with glowing clay diyas
  const nearUnitW = Math.max(240, Math.min(360, width * 0.8));
  const nearCopies = Math.ceil(width / nearUnitW) + 2;
  const nearBaseX = -nearUnitW + ((nearShift.x + stageIdx * 17) % nearUnitW);

  for (let c = 0; c < nearCopies; c += 1) {
    const ox = nearBaseX + c * nearUnitW;
    const s = nearUnitW / 320;
    const ny = height + nearShift.y;

    ctx.fillStyle = '#0F080B';
    ctx.fillRect(ox + 0 * s, ny - 54 * s, 96 * s, 90 * s);
    ctx.fillRect(ox + 110 * s, ny - 44 * s, 108 * s, 90 * s);
    ctx.fillRect(ox + 230 * s, ny - 60 * s, 92 * s, 90 * s);

    ctx.fillStyle = `rgba(255, 200, 96, ${(0.18 + glow * 0.45).toFixed(3)})`;
    ctx.fillRect(ox + 0 * s, ny - 54 * s, 96 * s, 2);
    ctx.fillRect(ox + 110 * s, ny - 44 * s, 108 * s, 2);
    ctx.fillRect(ox + 230 * s, ny - 60 * s, 92 * s, 2);

    const diyas: Array<[number, number]> = [
      [18, 54],
      [48, 54],
      [78, 54],
      [128, 44],
      [164, 44],
      [198, 44],
      [250, 60],
      [280, 60],
      [308, 60],
    ];
    for (let i = 0; i < diyas.length; i += 1) {
      const [dx, dy] = diyas[i];
      const lx = ox + dx * s;
      const ly = ny - dy * s;
      const flicker = reducedMotion ? 1 : 0.85 + Math.sin(time * 5.2 + i * 1.9 + c) * 0.15;

      ctx.fillStyle = `rgba(255, 195, 78, ${((0.18 + glow * 0.46) * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly - 4 * s, 7.5 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 245, 200, ${((0.35 + glow * 0.65) * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly - 4 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const bottomScrim = ctx.createLinearGradient(0, height - 56, 0, height);
  bottomScrim.addColorStop(0, 'rgba(12, 7, 10, 0)');
  bottomScrim.addColorStop(1, 'rgba(12, 7, 10, 0.88)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 56, width, 56);

  ctx.restore();
}

const DURGA_STAGE_THEMES: readonly {
  skyA: string;
  skyB: string;
  trim: string;
  motifs: 'bells' | 'bamboo' | 'alpona' | 'lotus' | 'dhunuchi' | 'rajbari';
}[] = [
  { skyA: 'rgba(165, 48, 58, 1)', skyB: 'rgba(226, 130, 82, 1)', trim: 'rgba(240, 199, 110, 1)', motifs: 'bells' },
  { skyA: 'rgba(130, 44, 88, 1)', skyB: 'rgba(218, 112, 92, 1)', trim: 'rgba(248, 212, 130, 1)', motifs: 'bamboo' },
  { skyA: 'rgba(148, 38, 46, 1)', skyB: 'rgba(232, 152, 74, 1)', trim: 'rgba(255, 232, 168, 1)', motifs: 'alpona' },
  { skyA: 'rgba(98, 42, 78, 1)', skyB: 'rgba(198, 92, 84, 1)', trim: 'rgba(245, 198, 112, 1)', motifs: 'lotus' },
  { skyA: 'rgba(172, 52, 42, 1)', skyB: 'rgba(242, 158, 66, 1)', trim: 'rgba(255, 214, 128, 1)', motifs: 'dhunuchi' },
  { skyA: 'rgba(138, 26, 48, 1)', skyB: 'rgba(236, 168, 86, 1)', trim: 'rgba(252, 224, 146, 1)', motifs: 'rajbari' },
];

/**
 * Durga Puja world parallax scene: distinct pandal themes & Puja ritual motifs
 * across all 18 stages (ghonta bells, bamboo arches, alpona halos, pushpanjali
 * lotus petals, dhunuchi incense smoke, and rajbari chalchitra colonnades).
 */
export function drawKolkataPandalParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  illumination: number,
  time: number,
  beatPhase: number,
  hasGates: boolean,
  reducedMotion: boolean,
  parallax: ParallaxOffset,
  showBoard: boolean,
  stageNumber = 1,
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const stageIdx = Math.max(0, stageNumber - 1);
  const pTheme = DURGA_STAGE_THEMES[stageIdx % DURGA_STAGE_THEMES.length];
  const beatRipple = hasGates ? Math.max(0, 1 - beatPhase * 2.4) : 0;

  const skyShift = computeLayerShift(parallax, 0.08, 22, 8);
  const farShift = computeLayerShift(parallax, 0.24, 28, 10);
  const midShift = computeLayerShift(parallax, 0.5, 34, 12);
  const nearShift = computeLayerShift(parallax, 0.85, 42, 14);

  ctx.save();

  // Layer 0: Stage-varied Sharad twilight wash
  const skyWash = ctx.createLinearGradient(0, height * 0.1, 0, height);
  skyWash.addColorStop(0, 'rgba(180, 48, 56, 0)');
  skyWash.addColorStop(
    0.45,
    pTheme.skyA.replace(', 1)', `, ${(0.09 + glow * 0.18).toFixed(3)})`),
  );
  skyWash.addColorStop(
    0.78,
    pTheme.skyB.replace(', 1)', `, ${(0.1 + glow * 0.24).toFixed(3)})`),
  );
  skyWash.addColorStop(1, `rgba(248, 214, 150, ${(0.14 + glow * 0.3).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.1, width, height * 0.9);

  drawNightStars(ctx, width, height, skyShift, time, reducedMotion, '#FFEAD0', 22);

  // Soft Sharad autumn clouds
  ctx.fillStyle = `rgba(242, 218, 200, ${(0.05 + glow * 0.05).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(width * 0.22 + skyShift.x, height * 0.22 + skyShift.y, 92, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(width * 0.78 + skyShift.x, height * 0.18 + skyShift.y, 110, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layer 1: Distant Kolkata heritage domes & swaying kashful plumes along the horizon
  const kashY = height - (showBoard ? 104 : 138) + farShift.y;
  ctx.fillStyle = '#231018';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, kashY - 12);
  const domeX = width * 0.5 + farShift.x;
  ctx.lineTo(domeX - 96, kashY - 12);
  ctx.lineTo(domeX - 82, kashY - 46);
  ctx.quadraticCurveTo(domeX, kashY - 102, domeX + 82, kashY - 46);
  ctx.lineTo(domeX + 96, kashY - 12);
  ctx.lineTo(width, kashY - 12);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Swaying kashful plumes (denser in Agomoni/early stages)
  const plumeCount = pTheme.motifs === 'bells' ? 22 : width > 700 ? 18 : 12;
  ctx.strokeStyle = 'rgba(248, 238, 224, 0.24)';
  ctx.fillStyle = 'rgba(255, 248, 236, 0.28)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < plumeCount; i += 1) {
    const px = ((i + 0.5) / plumeCount) * (width + 60) - 30 + farShift.x;
    const sway = reducedMotion ? 0 : Math.sin(time * 1.3 + i * 0.9 + stageIdx) * 6;
    const ph = 24 + ((i + stageIdx) % 3) * 10;
    ctx.beginPath();
    ctx.moveTo(px, kashY + 18);
    ctx.quadraticCurveTo(px + sway * 0.4, kashY - ph * 0.4, px + sway, kashY - ph);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(px + sway, kashY - ph, 3.2, 8.5, sway * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 2: Symmetrical Pandal Mandap Facade with stage-specific ritual details
  const pandalCenterX = width * 0.5 + midShift.x * 0.7;
  const pandalW = Math.min(width * 0.94, showBoard ? 560 : 460);
  const leftPillarX = pandalCenterX - pandalW * 0.47;
  const rightPillarX = pandalCenterX + pandalW * 0.47;
  const canopyY = (showBoard ? 112 : Math.min(96, height * 0.12)) + midShift.y * 0.5;

  // Flanking ornamental pandal pillars
  ctx.fillStyle = pTheme.motifs === 'bamboo' ? 'rgba(56, 36, 20, 0.76)' : 'rgba(42, 16, 26, 0.78)';
  ctx.fillRect(leftPillarX - 10, canopyY, 20, height - canopyY);
  ctx.fillRect(rightPillarX - 10, canopyY, 20, height - canopyY);

  ctx.strokeStyle = pTheme.trim.replace(
    ', 1)',
    `, ${(0.18 + glow * 0.28 + beatRipple * 0.16).toFixed(3)})`,
  );
  ctx.lineWidth = 1.4;
  ctx.strokeRect(leftPillarX - 10, canopyY, 20, height - canopyY);
  ctx.strokeRect(rightPillarX - 10, canopyY, 20, height - canopyY);

  // Stage ritual motif overlays (subtle, non-intrusive around flanks/canopy)
  if (pTheme.motifs === 'bamboo') {
    // Diagonal woven bamboo crosshatch inside pillars
    ctx.strokeStyle = 'rgba(240, 199, 110, 0.26)';
    ctx.lineWidth = 1;
    for (let y = canopyY + 12; y < height - 60; y += 22) {
      for (const px of [leftPillarX, rightPillarX]) {
        ctx.beginPath();
        ctx.moveTo(px - 9, y);
        ctx.lineTo(px + 9, y + 14);
        ctx.moveTo(px + 9, y);
        ctx.lineTo(px - 9, y + 14);
        ctx.stroke();
      }
    }
  } else if (pTheme.motifs === 'bells') {
    // Hanging brass temple bells (ghonta) near upper left/right pandal eaves
    for (const bx of [leftPillarX + 26, rightPillarX - 26]) {
      const swing = reducedMotion ? 0 : Math.sin(time * 2.1 + bx) * 2.2;
      ctx.strokeStyle = 'rgba(245, 202, 112, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, canopyY + 4);
      ctx.lineTo(bx + swing, canopyY + 26);
      ctx.stroke();
      ctx.fillStyle = 'rgba(240, 199, 110, 0.55)';
      ctx.beginPath();
      ctx.moveTo(bx + swing - 6, canopyY + 34);
      ctx.quadraticCurveTo(bx + swing, canopyY + 20, bx + swing + 6, canopyY + 34);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pTheme.motifs === 'dhunuchi' && showBoard) {
    // Rising dhunuchi incense smoke wisps near lower corners
    for (const [dx, side] of [[width * 0.1, 1], [width * 0.9, -1]] as const) {
      ctx.strokeStyle = `rgba(255, 232, 198, ${(0.16 + glow * 0.14).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const sway = reducedMotion ? 0 : Math.sin(time * 1.4) * 9 * side;
      ctx.moveTo(dx, height - 68);
      ctx.bezierCurveTo(dx + sway, height - 130, dx - sway, height - 190, dx + sway * 0.5, height - 240);
      ctx.stroke();
    }
  } else if (pTheme.motifs === 'lotus') {
    // Floating lotus petals drifting softly near flanking pillars
    for (let i = 0; i < 8; i += 1) {
      const lx = i % 2 === 0 ? width * 0.11 + (i * 7) % 30 : width * 0.89 - (i * 7) % 30;
      const drift = reducedMotion ? 0 : ((time * 18 + i * 44) % (height * 0.55));
      const ly = height * 0.2 + drift;
      ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4.5, 2.2, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pTheme.motifs === 'rajbari') {
    // Grand Chalchitra arch crown rays high behind upper pandal
    ctx.strokeStyle = `rgba(252, 224, 146, ${(0.18 + glow * 0.22).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(pandalCenterX, canopyY + 12, pandalW * 0.28, Math.PI, 0);
    ctx.stroke();
  }

  // Scalloped mandap canopy & hanging brass pradeep/chandmala drops
  const scallopCount = Math.max(5, Math.floor(width / 64));
  const scallopW = (width + 64) / scallopCount;
  ctx.strokeStyle = pTheme.trim.replace(
    ', 1)',
    `, ${(0.22 + glow * 0.28 + beatRipple * 0.18).toFixed(3)})`,
  );
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < scallopCount; i += 1) {
    const sx = -32 + i * scallopW + midShift.x * 0.4;
    ctx.moveTo(sx, canopyY);
    ctx.quadraticCurveTo(sx + scallopW * 0.5, canopyY + 14, sx + scallopW, canopyY);
  }
  ctx.stroke();

  for (let i = 1; i < scallopCount; i += 1) {
    const tx = -32 + i * scallopW + midShift.x * 0.4;
    const ty = canopyY + 9;
    const flicker = reducedMotion ? 1 : 0.88 + Math.sin(time * 3.8 + i * 1.1) * 0.12;
    ctx.strokeStyle = `rgba(240, 199, 110, ${(0.2 + glow * 0.2).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx, canopyY);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 224, 148, ${((0.26 + glow * 0.56 + beatRipple * 0.18) * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(tx, ty + 1.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 3: Foreground arched pandal colonnade silhouette pulsing on dhak beats
  const archUnit = Math.max(72, Math.min(112, width / 4.5));
  const archCount = Math.ceil(width / archUnit) + 2;
  const archBaseX = -archUnit + ((nearShift.x + stageIdx * 23) % archUnit);
  const archBaseH = Math.min(118, Math.max(82, height * 0.13));
  const ay = height + nearShift.y * 0.65;

  ctx.fillStyle = '#180B11';
  ctx.beginPath();
  ctx.moveTo(archBaseX, height);
  ctx.lineTo(archBaseX, ay - archBaseH * 0.7);
  for (let i = 0; i < archCount; i += 1) {
    const ax = archBaseX + i * archUnit;
    ctx.lineTo(ax + archUnit * 0.12, ay - archBaseH * 0.7);
    ctx.quadraticCurveTo(
      ax + archUnit * 0.5,
      ay - archBaseH * 1.24,
      ax + archUnit * 0.88,
      ay - archBaseH * 0.7,
    );
    ctx.lineTo(ax + archUnit, ay - archBaseH * 0.7);
  }
  ctx.lineTo(width + archUnit, height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `rgba(240, 199, 110, ${(0.22 + glow * 0.36 + beatRipple * 0.32).toFixed(3)})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < archCount; i += 1) {
    const ax = archBaseX + i * archUnit;
    ctx.moveTo(ax + archUnit * 0.12, ay - archBaseH * 0.7);
    ctx.quadraticCurveTo(
      ax + archUnit * 0.5,
      ay - archBaseH * 1.24,
      ax + archUnit * 0.88,
      ay - archBaseH * 0.7,
    );
  }
  ctx.stroke();

  for (let i = 0; i < archCount; i += 1) {
    const lx = archBaseX + (i + 0.5) * archUnit;
    const ly = ay - archBaseH * 0.8;
    const flicker = reducedMotion ? 1 : 0.88 + Math.sin(time * 4.2 + i * 1.3) * 0.12;
    ctx.fillStyle =
      pTheme.motifs === 'lotus' && i % 2 === 1
        ? `rgba(255, 118, 148, ${((0.28 + glow * 0.6) * flicker).toFixed(3)})`
        : `rgba(255, 214, 130, ${((0.24 + glow * 0.72 + beatRipple * 0.16) * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const bottomScrim = ctx.createLinearGradient(0, height - 72, 0, height);
  bottomScrim.addColorStop(0, 'rgba(18, 9, 14, 0)');
  bottomScrim.addColorStop(1, 'rgba(18, 9, 14, 0.92)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 72, width, 72);

  ctx.restore();
}

const CHRISTMAS_STAGE_THEMES: readonly {
  skyMid: string;
  auroraA: string;
  auroraB: string;
  decor: 'candles' | 'garland' | 'aurora' | 'cathedral' | 'belltower' | 'sleigh';
}[] = [
  { skyMid: 'rgba(28, 72, 74, 1)', auroraA: 'rgba(52, 211, 153, 1)', auroraB: 'rgba(110, 231, 183, 1)', decor: 'candles' },
  { skyMid: 'rgba(22, 68, 62, 1)', auroraA: 'rgba(74, 222, 128, 1)', auroraB: 'rgba(250, 204, 21, 1)', decor: 'garland' },
  { skyMid: 'rgba(24, 58, 86, 1)', auroraA: 'rgba(45, 212, 191, 1)', auroraB: 'rgba(167, 139, 250, 1)', decor: 'aurora' },
  { skyMid: 'rgba(34, 46, 84, 1)', auroraA: 'rgba(96, 165, 250, 1)', auroraB: 'rgba(244, 114, 182, 1)', decor: 'cathedral' },
  { skyMid: 'rgba(24, 62, 66, 1)', auroraA: 'rgba(52, 211, 153, 1)', auroraB: 'rgba(251, 146, 60, 1)', decor: 'belltower' },
  { skyMid: 'rgba(20, 44, 78, 1)', auroraA: 'rgba(129, 140, 248, 1)', auroraB: 'rgba(250, 204, 21, 1)', decor: 'sleigh' },
];

/**
 * Christmas world parallax scene: aurora borealis ribbons, distant alpine snow
 * peaks, stage-unique festive decorations (garlands, stained glass rose tracery,
 * bell-tower steeple, starlit comet trail) & cozy foreground village.
 */
export function drawSnowyVillageParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  illumination: number,
  time: number,
  reducedMotion: boolean,
  parallax: ParallaxOffset,
  isTreeFinale: boolean,
  completed: boolean,
  showBoard: boolean,
  stageNumber = 1,
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const stageIdx = Math.max(0, stageNumber - 1);
  const cTheme = CHRISTMAS_STAGE_THEMES[stageIdx % CHRISTMAS_STAGE_THEMES.length];

  const skyShift = computeLayerShift(parallax, 0.08, 22, 8);
  const farShift = computeLayerShift(parallax, 0.24, 28, 10);
  const midShift = computeLayerShift(parallax, 0.5, 34, 12);
  const nearShift = computeLayerShift(parallax, 0.88, 42, 14);

  ctx.save();

  // Layer 0: Stage-tuned winter twilight sky wash
  const skyWash = ctx.createLinearGradient(0, height * 0.1, 0, height);
  skyWash.addColorStop(0, 'rgba(20, 48, 52, 0)');
  skyWash.addColorStop(
    0.5,
    cTheme.skyMid.replace(', 1)', `, ${(0.09 + glow * 0.2).toFixed(3)})`),
  );
  skyWash.addColorStop(0.84, `rgba(232, 190, 101, ${(0.06 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(1, `rgba(218, 238, 240, ${(0.1 + glow * 0.18).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.1, width, height * 0.9);

  // Aurora borealis ribbon tuned to the stage palette
  const auroraWave = reducedMotion ? 0 : Math.sin(time * 0.45 + stageIdx * 0.7) * 16;
  const auroraIntensity = cTheme.decor === 'aurora' ? 0.2 : 0.11;
  const auroraGrad = ctx.createLinearGradient(0, height * 0.06, width, height * 0.34);
  auroraGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
  auroraGrad.addColorStop(
    0.32,
    cTheme.auroraA.replace(', 1)', `, ${(auroraIntensity + glow * 0.09).toFixed(3)})`),
  );
  auroraGrad.addColorStop(
    0.65,
    cTheme.auroraB.replace(', 1)', `, ${(auroraIntensity * 0.75 + glow * 0.07).toFixed(3)})`),
  );
  auroraGrad.addColorStop(1, 'rgba(232, 190, 101, 0)');
  ctx.fillStyle = auroraGrad;
  ctx.beginPath();
  ctx.moveTo(-40, height * 0.24 + skyShift.y);
  ctx.bezierCurveTo(
    width * 0.28 + skyShift.x,
    height * 0.1 + auroraWave + skyShift.y,
    width * 0.68 + skyShift.x,
    height * 0.28 - auroraWave + skyShift.y,
    width + 40,
    height * 0.12 + skyShift.y,
  );
  ctx.lineTo(width + 40, height * 0.26 + skyShift.y);
  ctx.bezierCurveTo(
    width * 0.66 + skyShift.x,
    height * 0.36 - auroraWave + skyShift.y,
    width * 0.3 + skyShift.x,
    height * 0.22 + auroraWave + skyShift.y,
    -40,
    height * 0.32 + skyShift.y,
  );
  ctx.closePath();
  ctx.fill();

  drawNightStars(ctx, width, height, skyShift, time, reducedMotion, '#EAF6F5', 32 + (stageIdx % 4) * 4);

  // Per-stage decorative sky / architectural motifs
  if (showBoard && cTheme.decor === 'garland') {
    // Festive evergreen garland swags draped along upper left & right corners
    for (const side of [0, 1]) {
      const gx0 = side === 0 ? 0 : width * 0.65;
      const gx1 = side === 0 ? width * 0.35 : width;
      ctx.strokeStyle = 'rgba(22, 101, 52, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx0, 96);
      ctx.quadraticCurveTo((gx0 + gx1) * 0.5, 134, gx1, 96);
      ctx.stroke();
      for (let b = 1; b <= 4; b += 1) {
        const u = b / 5;
        const bx = gx0 + (gx1 - gx0) * u;
        const by = 96 + Math.sin(u * Math.PI) * 19;
        ctx.fillStyle = b % 2 === 0 ? '#FF5A63' : '#FACC15';
        ctx.beginPath();
        ctx.arc(bx, by + 3, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (showBoard && cTheme.decor === 'cathedral') {
    // Subtle translucent cathedral rose window tracery centered softly in sky
    const rx = width * 0.5 + skyShift.x * 0.5;
    const ry = height * 0.28 + skyShift.y * 0.5;
    const rr = Math.min(width, height) * 0.2;
    ctx.strokeStyle = `rgba(232, 190, 101, ${(0.09 + glow * 0.08).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 8; k += 1) {
      const ang = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(ang) * rr, ry + Math.sin(ang) * rr);
      ctx.stroke();
    }
  } else if (showBoard && cTheme.decor === 'sleigh') {
    // Golden winter comet arc sweeping across upper sky
    const cometX = width * 0.78 + skyShift.x;
    const cometY = height * 0.16 + skyShift.y;
    const trail = ctx.createLinearGradient(cometX - 86, cometY + 18, cometX, cometY);
    trail.addColorStop(0, 'rgba(250, 204, 21, 0)');
    trail.addColorStop(1, 'rgba(254, 240, 138, 0.55)');
    ctx.strokeStyle = trail;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cometX - 86, cometY + 18);
    ctx.quadraticCurveTo(cometX - 38, cometY + 2, cometX, cometY);
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(cometX, cometY, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 1: Distant moonlit snow-dusted alpine peaks
  const peakUnitW = Math.max(320, Math.min(480, width * 0.95));
  const peakCopies = Math.ceil(width / peakUnitW) + 2;
  const peakBaseX = -peakUnitW + ((farShift.x + stageIdx * 51) % peakUnitW);
  const peakBaseY = height - (showBoard ? 74 : 96) + farShift.y;

  ctx.fillStyle = '#0F262B';
  for (let c = 0; c < peakCopies; c += 1) {
    const ox = peakBaseX + c * peakUnitW;
    const s = peakUnitW / 380;

    ctx.beginPath();
    ctx.moveTo(ox, height);
    ctx.lineTo(ox + 20 * s, peakBaseY - 96 * s);
    ctx.lineTo(ox + 115 * s, peakBaseY - 38 * s);
    ctx.lineTo(ox + 195 * s, peakBaseY - 124 * s);
    ctx.lineTo(ox + 275 * s, peakBaseY - 52 * s);
    ctx.lineTo(ox + 340 * s, peakBaseY - 102 * s);
    ctx.lineTo(ox + peakUnitW, peakBaseY - 40 * s);
    ctx.lineTo(ox + peakUnitW, height);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(214, 238, 240, ${(0.18 + glow * 0.14).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox + 20 * s, peakBaseY - 96 * s);
    ctx.lineTo(ox + 66 * s, peakBaseY - 68 * s);
    ctx.moveTo(ox + 195 * s, peakBaseY - 124 * s);
    ctx.lineTo(ox + 236 * s, peakBaseY - 87 * s);
    ctx.moveTo(ox + 340 * s, peakBaseY - 102 * s);
    ctx.lineTo(ox + 372 * s, peakBaseY - 72 * s);
    ctx.stroke();
  }

  // Layer 2: Mid-ground village Christmas tree (finale / menus / late winter stages)
  if (isTreeFinale || !showBoard || stageNumber % 4 === 0) {
    const tcx = width * 0.5 + midShift.x * 0.65;
    const baseY = height - 86 + midShift.y * 0.5;
    const treeH = showBoard ? Math.min(height * 0.64, 520) : Math.min(height * 0.48, 360);
    const halfW = Math.min(width * 0.34, treeH * 0.42);

    ctx.fillStyle = `rgba(14, 42, 36, ${showBoard ? 0.44 : 0.36})`;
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

    const dotColors = ['#FF5A63', '#34D399', '#FACC15', '#FFFBE8'];
    for (let i = 0; i < 24; i += 1) {
      const frac = i / 23;
      const ly = baseY - treeH * (0.12 + frac * 0.78);
      const maxX = halfW * (1 - frac * 0.82);
      const lx = tcx + Math.sin(i * 2.4) * maxX * 0.82;
      const twinkle = reducedMotion ? 1 : 0.7 + Math.sin(time * 4.5 + i * 1.1) * 0.3;
      ctx.fillStyle = dotColors[i % dotColors.length];
      ctx.globalAlpha = (completed ? 0.9 : 0.16 + glow * 0.48) * twinkle;
      ctx.beginPath();
      ctx.arc(lx, ly, completed ? 3.2 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Rolling snowy mid-hill
  const hillBase = height - Math.min(92, Math.max(72, height * 0.1)) + midShift.y;
  ctx.fillStyle = '#112529';
  ctx.beginPath();
  ctx.moveTo(-60, height);
  ctx.lineTo(-60, hillBase + 14);
  ctx.quadraticCurveTo(width * 0.25 + midShift.x, hillBase - 24, width * 0.54 + midShift.x, hillBase + 6);
  ctx.quadraticCurveTo(width * 0.8 + midShift.x, hillBase + 26, width + 60, hillBase - 14);
  ctx.lineTo(width + 60, height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `rgba(218, 240, 242, ${(0.22 + glow * 0.24).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-60, hillBase + 14);
  ctx.quadraticCurveTo(width * 0.25 + midShift.x, hillBase - 24, width * 0.54 + midShift.x, hillBase + 6);
  ctx.quadraticCurveTo(width * 0.8 + midShift.x, hillBase + 26, width + 60, hillBase - 14);
  ctx.stroke();

  // Layer 3: Foreground snowy cottages, bell towers, snow-laden pines & streetlamps
  const unitW = Math.max(240, Math.min(360, width * 0.82));
  const copies = Math.ceil(width / unitW) + 2;
  const baseX = -unitW + ((nearShift.x + stageIdx * 31) % unitW);
  const ground = height - 46 + nearShift.y * 0.6;

  for (let c = 0; c < copies; c += 1) {
    const ox = baseX + c * unitW;
    const s = unitW / 320;

    const drawPine = (px: number, ph: number) => {
      ctx.fillStyle = '#0D211F';
      ctx.beginPath();
      ctx.moveTo(px, ground - ph);
      ctx.lineTo(px + 13 * s, ground - ph * 0.32);
      ctx.lineTo(px - 13 * s, ground - ph * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px, ground - ph * 0.72);
      ctx.lineTo(px + 17 * s, ground + 6);
      ctx.lineTo(px - 17 * s, ground + 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(232, 246, 248, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px - 7 * s, ground - ph * 0.66);
      ctx.lineTo(px, ground - ph);
      ctx.lineTo(px + 7 * s, ground - ph * 0.66);
      ctx.stroke();
    };

    drawPine(ox + 26 * s, 72 * s);
    drawPine(ox + 292 * s, 64 * s);

    const drawCottage = (hx: number, hw: number, hh: number, winOffsets: number[], chimney: boolean, spire = false) => {
      const hy = ground - hh;
      ctx.fillStyle = '#132024';
      ctx.fillRect(hx, hy, hw, hh + 12);

      ctx.beginPath();
      ctx.moveTo(hx - 6 * s, hy + 2);
      ctx.lineTo(hx + hw * 0.5, hy - (spire ? 42 : 22) * s);
      ctx.lineTo(hx + hw + 6 * s, hy + 2);
      ctx.closePath();
      ctx.fill();

      if (chimney && !spire) {
        const cx = hx + hw * 0.72;
        const cy = hy - 20 * s;
        ctx.fillStyle = '#19292E';
        ctx.fillRect(cx, cy, 6 * s, 14 * s);
        const puffShift = reducedMotion ? 0 : Math.sin(time * 1.4 + hx) * 4;
        ctx.fillStyle = 'rgba(226, 240, 244, 0.16)';
        ctx.beginPath();
        ctx.arc(cx + 3 * s + puffShift * 0.4, cy - 6 * s, 4 * s, 0, Math.PI * 2);
        ctx.arc(cx + 7 * s + puffShift, cy - 13 * s, 5.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(235, 246, 248, ${(0.38 + glow * 0.24).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx - 5 * s, hy + 1);
      ctx.lineTo(hx + hw * 0.5, hy - (spire ? 42 : 22) * s);
      ctx.lineTo(hx + hw + 5 * s, hy + 1);
      ctx.stroke();

      for (const wx of winOffsets) {
        const flicker = reducedMotion ? 1 : 0.9 + Math.sin(time * 3.1 + wx + c) * 0.1;
        ctx.fillStyle = `rgba(255, 214, 128, ${((0.3 + glow * 0.7) * flicker).toFixed(3)})`;
        ctx.fillRect(hx + wx * s, hy + 10 * s, 7 * s, 9 * s);
      }
    };

    drawCottage(ox + 64 * s, 48 * s, 32 * s, [10, 30], true);
    drawCottage(
      ox + 152 * s,
      56 * s,
      cTheme.decor === 'belltower' ? 52 * s : 38 * s,
      [10, 25, 40],
      false,
      cTheme.decor === 'belltower',
    );
    drawCottage(ox + 230 * s, 42 * s, 28 * s, [17], true);

    const lx = ox + 128 * s;
    ctx.strokeStyle = 'rgba(206, 224, 224, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx, ground + 6);
    ctx.lineTo(lx, ground - 26 * s);
    ctx.stroke();
    const lampHalo = ctx.createRadialGradient(lx, ground - 27 * s, 1, lx, ground - 27 * s, 11 * s);
    lampHalo.addColorStop(0, `rgba(255, 232, 160, ${(0.36 + glow * 0.5).toFixed(3)})`);
    lampHalo.addColorStop(1, 'rgba(232, 190, 101, 0)');
    ctx.fillStyle = lampHalo;
    ctx.beginPath();
    ctx.arc(lx, ground - 27 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6D6';
    ctx.beginPath();
    ctx.arc(lx, ground - 27 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  const bottomScrim = ctx.createLinearGradient(0, height - 72, 0, height);
  bottomScrim.addColorStop(0, 'rgba(9, 18, 21, 0)');
  bottomScrim.addColorStop(1, 'rgba(9, 18, 21, 0.94)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 72, width, 72);

  ctx.restore();
}
