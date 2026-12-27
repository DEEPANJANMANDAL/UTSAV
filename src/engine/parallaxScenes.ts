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

  // Carve crescent subtly using source-atop-free matching dark shadow? Keep clean dual arc path:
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
    const twinkle = reducedMotion ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(time * (1.1 + (i % 4) * 0.35) + i));
    const r = i % 5 === 0 ? 1.8 : 1.1;
    ctx.globalAlpha = twinkle * 0.72;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Diwali world parallax scene: layered Indian rooftops with distant domes &
 * chhatris, ascending sky lanterns (kandils), mid-ground jharokha terraces
 * draped in marigold garlands, and foreground rooftops lined with clay diyas.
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
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const skyShift = computeLayerShift(parallax, 0.09, 24, 8);
  const farShift = computeLayerShift(parallax, 0.24, 28, 10);
  const midShift = computeLayerShift(parallax, 0.52, 34, 12);
  const nearShift = computeLayerShift(parallax, 0.88, 42, 14);
  const baseLine = showBoard ? height : height - 132;

  ctx.save();

  // Layer 0: Warm twilight sky wash brightening as diyas light up
  const skyWash = ctx.createLinearGradient(0, height * 0.12, 0, height);
  skyWash.addColorStop(0, 'rgba(245, 158, 11, 0)');
  skyWash.addColorStop(0.5, `rgba(224, 109, 59, ${(0.05 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(0.8, `rgba(245, 178, 52, ${(0.12 + glow * 0.3).toFixed(3)})`);
  skyWash.addColorStop(1, `rgba(253, 224, 136, ${(0.16 + glow * 0.36).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.12, width, height * 0.88);

  drawNightStars(ctx, width, height, skyShift, time, reducedMotion, '#FFE8B6', 28);

  // Soft crescent moon high-right
  const moonX = width * 0.8 + skyShift.x;
  const moonY = Math.max(82, height * 0.16) + skyShift.y;
  drawCrescentMoon(
    ctx,
    moonX,
    moonY,
    Math.min(20, Math.max(13, width * 0.036)),
    `rgba(255, 214, 130, ${(0.22 + glow * 0.16).toFixed(3)})`,
    'rgba(255, 240, 200, 0.78)',
  );

  // Softly ascending golden sky lanterns (kandils) in upper sky
  const lanternCount = width > 700 ? 7 : 5;
  for (let i = 0; i < lanternCount; i += 1) {
    const frac = (i + 0.5) / lanternCount;
    const sway = reducedMotion ? 0 : Math.sin(time * 0.65 + i * 2.1) * 10;
    const driftY = reducedMotion ? 0 : ((time * (6 + (i % 3) * 2.5) + i * 54) % (height * 0.56));
    const lx = frac * width + sway + farShift.x * 0.8;
    const ly = height * 0.68 - driftY + farShift.y;
    if (ly < 60 || ly > height * 0.78) continue;

    const lr = 4.2 + (i % 2) * 1.4;
    const lh = ctx.createRadialGradient(lx, ly, 1, lx, ly, lr * 3.2);
    lh.addColorStop(0, `rgba(255, 224, 140, ${(0.34 + glow * 0.28).toFixed(3)})`);
    lh.addColorStop(1, 'rgba(245, 166, 35, 0)');
    ctx.fillStyle = lh;
    ctx.beginPath();
    ctx.arc(lx, ly, lr * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 202, 102, ${(0.58 + glow * 0.3).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(lx - lr * 0.65, ly - lr, lr * 1.3, lr * 1.85, 2);
    ctx.fill();
  }

  // Layer 1: Distant palaces, temple shikhara spires & chhatri domes
  const farUnitW = Math.max(280, Math.min(420, width * 0.9));
  const farCopies = Math.ceil(width / farUnitW) + 2;
  const farBaseX = -farUnitW + (farShift.x % farUnitW);

  ctx.fillStyle = glow > 0.45 ? '#2C1717' : '#1E1115';
  for (let c = 0; c < farCopies; c += 1) {
    const ox = farBaseX + c * farUnitW;
    const s = farUnitW / 380;
    const fy = baseLine + 12 + farShift.y;

    ctx.beginPath();
    ctx.moveTo(ox, height);
    ctx.lineTo(ox, fy - 110 * s);
    ctx.lineTo(ox + 56 * s, fy - 110 * s);
    // Stepped temple shikhara
    ctx.lineTo(ox + 64 * s, fy - 138 * s);
    ctx.quadraticCurveTo(ox + 82 * s, fy - 178 * s, ox + 100 * s, fy - 138 * s);
    ctx.lineTo(ox + 108 * s, fy - 102 * s);
    ctx.lineTo(ox + 168 * s, fy - 102 * s);
    // Rounded haveli dome
    ctx.arc(ox + 206 * s, fy - 104 * s, 32 * s, Math.PI, 0, false);
    ctx.lineTo(ox + 244 * s, fy - 96 * s);
    ctx.lineTo(ox + 292 * s, fy - 96 * s);
    // Small chhatri pavilion
    ctx.lineTo(ox + 296 * s, fy - 122 * s);
    ctx.quadraticCurveTo(ox + 318 * s, fy - 150 * s, ox + 340 * s, fy - 122 * s);
    ctx.lineTo(ox + 344 * s, fy - 96 * s);
    ctx.lineTo(ox + farUnitW, fy - 96 * s);
    ctx.lineTo(ox + farUnitW, height);
    ctx.closePath();
    ctx.fill();

    // Subtle warm spire finial dots (separate beginPath per dot to avoid chord lines)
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

  // Layer 2: Mid-ground terraced rooftops with jharokha balconies & glowing arched windows
  const midUnitW = Math.max(260, Math.min(380, width * 0.85));
  const midCopies = Math.ceil(width / midUnitW) + 2;
  const midBaseX = -midUnitW + (midShift.x % midUnitW);

  for (let c = 0; c < midCopies; c += 1) {
    const ox = midBaseX + c * midUnitW;
    const s = midUnitW / 340;
    const my = baseLine + 16 + midShift.y;

    ctx.fillStyle = '#180E12';
    ctx.fillRect(ox + 6 * s, my - 96 * s, 84 * s, height - (my - 96 * s));
    ctx.fillRect(ox + 98 * s, my - 72 * s, 102 * s, height - (my - 72 * s));
    ctx.fillRect(ox + 208 * s, my - 108 * s, 86 * s, height - (my - 108 * s));
    ctx.fillRect(ox + 300 * s, my - 80 * s, 46 * s, height - (my - 80 * s));

    // Terracotta rim illumination along mid rooftops
    ctx.fillStyle = `rgba(245, 185, 86, ${(0.14 + glow * 0.36).toFixed(3)})`;
    ctx.fillRect(ox + 6 * s, my - 96 * s, 84 * s, 2);
    ctx.fillRect(ox + 98 * s, my - 72 * s, 102 * s, 2);
    ctx.fillRect(ox + 208 * s, my - 108 * s, 86 * s, 2);
    ctx.fillRect(ox + 300 * s, my - 80 * s, 46 * s, 2);

    // Glowing jharokha arched windows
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
      ctx.fillStyle = glow > 0.35
        ? `rgba(255, 224, 138, ${alpha.toFixed(3)})`
        : `rgba(245, 166, 35, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(ox + wx * s, my - wy * s, 9 * s, 14 * s, [5 * s, 5 * s, 1, 1]);
      ctx.fill();
    }

    // Draped marigold toran garlands between mid rooftops
    ctx.strokeStyle = `rgba(245, 158, 11, ${(0.22 + glow * 0.35).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox + 88 * s, my - 92 * s);
    ctx.quadraticCurveTo(ox + 148 * s, my - 72 * s, ox + 208 * s, my - 102 * s);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 206, 98, ${(0.24 + glow * 0.65).toFixed(3)})`;
    for (let t = 1; t < 7; t += 1) {
      const u = t / 7;
      const gx = (1 - u) * (1 - u) * (ox + 88 * s) + 2 * (1 - u) * u * (ox + 148 * s) + u * u * (ox + 208 * s);
      const gy = (1 - u) * (1 - u) * (my - 92 * s) + 2 * (1 - u) * u * (my - 72 * s) + u * u * (my - 102 * s);
      ctx.beginPath();
      ctx.arc(gx, gy, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Layer 3: Near foreground parapet rooftops lined with glowing clay diyas
  const nearUnitW = Math.max(240, Math.min(360, width * 0.8));
  const nearCopies = Math.ceil(width / nearUnitW) + 2;
  const nearBaseX = -nearUnitW + (nearShift.x % nearUnitW);

  for (let c = 0; c < nearCopies; c += 1) {
    const ox = nearBaseX + c * nearUnitW;
    const s = nearUnitW / 320;
    const ny = height + nearShift.y;

    ctx.fillStyle = '#0F080B';
    ctx.fillRect(ox + 0 * s, ny - 54 * s, 96 * s, 90 * s);
    ctx.fillRect(ox + 110 * s, ny - 44 * s, 108 * s, 90 * s);
    ctx.fillRect(ox + 230 * s, ny - 60 * s, 92 * s, 90 * s);

    // Warm rim line along foreground parapets
    ctx.fillStyle = `rgba(255, 200, 96, ${(0.18 + glow * 0.45).toFixed(3)})`;
    ctx.fillRect(ox + 0 * s, ny - 54 * s, 96 * s, 2);
    ctx.fillRect(ox + 110 * s, ny - 44 * s, 108 * s, 2);
    ctx.fillRect(ox + 230 * s, ny - 60 * s, 92 * s, 2);

    // Flickering clay diyas perched along the near rooftops
    const diyas: Array<[number, number]> = [
      [18, 54], [48, 54], [78, 54],
      [128, 44], [164, 44], [198, 44],
      [250, 60], [280, 60], [308, 60],
    ];
    for (let i = 0; i < diyas.length; i += 1) {
      const [dx, dy] = diyas[i];
      const lx = ox + dx * s;
      const ly = ny - dy * s;
      const flicker = reducedMotion ? 1 : 0.85 + Math.sin(time * 5.2 + i * 1.9 + c) * 0.15;

      // Subtle glowing halo
      ctx.fillStyle = `rgba(255, 195, 78, ${((0.18 + glow * 0.46) * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly - 4 * s, 7.5 * s, 0, Math.PI * 2);
      ctx.fill();

      // Tiny flame dot
      ctx.fillStyle = `rgba(255, 245, 200, ${((0.35 + glow * 0.65) * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly - 4 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft bottom scrim for crisp UI dock contrast
  const bottomScrim = ctx.createLinearGradient(0, height - 56, 0, height);
  bottomScrim.addColorStop(0, 'rgba(12, 7, 10, 0)');
  bottomScrim.addColorStop(1, 'rgba(12, 7, 10, 0.88)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 56, width, 56);

  ctx.restore();
}

/**
 * Durga Puja world parallax scene: reverent Sharad evening sky, distant
 * Kolkata heritage domes & swaying kashful plumes, symmetrical pandal mandap
 * facade, and foreground arched colonnade pulsing gently on dhak drum beats.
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
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const beatRipple = hasGates ? Math.max(0, 1 - beatPhase * 2.4) : 0;
  const skyShift = computeLayerShift(parallax, 0.08, 22, 8);
  const farShift = computeLayerShift(parallax, 0.24, 28, 10);
  const midShift = computeLayerShift(parallax, 0.5, 34, 12);
  const nearShift = computeLayerShift(parallax, 0.85, 42, 14);

  ctx.save();

  // Layer 0: Warm Sharad twilight wash
  const skyWash = ctx.createLinearGradient(0, height * 0.1, 0, height);
  skyWash.addColorStop(0, 'rgba(180, 48, 56, 0)');
  skyWash.addColorStop(0.45, `rgba(165, 48, 58, ${(0.08 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(0.78, `rgba(226, 130, 82, ${(0.1 + glow * 0.24).toFixed(3)})`);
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
  // Subtle distant colonial dome silhouette
  const domeX = width * 0.5 + farShift.x;
  ctx.lineTo(domeX - 96, kashY - 12);
  ctx.lineTo(domeX - 82, kashY - 46);
  ctx.quadraticCurveTo(domeX, kashY - 102, domeX + 82, kashY - 46);
  ctx.lineTo(domeX + 96, kashY - 12);
  ctx.lineTo(width, kashY - 12);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Swaying kashful grass plumes along both edges
  const plumeCount = width > 700 ? 18 : 12;
  ctx.strokeStyle = 'rgba(248, 238, 224, 0.22)';
  ctx.fillStyle = 'rgba(255, 248, 236, 0.26)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < plumeCount; i += 1) {
    const px = ((i + 0.5) / plumeCount) * (width + 60) - 30 + farShift.x;
    const sway = reducedMotion ? 0 : Math.sin(time * 1.3 + i * 0.9) * 6;
    const ph = 24 + (i % 3) * 10;
    ctx.beginPath();
    ctx.moveTo(px, kashY + 18);
    ctx.quadraticCurveTo(px + sway * 0.4, kashY - ph * 0.4, px + sway, kashY - ph);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(px + sway, kashY - ph, 3.2, 8.5, sway * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 2: Symmetrical Kolkata pandal mandap facade (chalchitra crown & twin pillars)
  const pandalCenterX = width * 0.5 + midShift.x * 0.7;
  const pandalW = Math.min(width * 0.94, showBoard ? 540 : 460);
  const leftPillarX = pandalCenterX - pandalW * 0.47;
  const rightPillarX = pandalCenterX + pandalW * 0.47;
  const canopyY = (showBoard ? 118 : Math.min(96, height * 0.12)) + midShift.y * 0.5;

  // Flanking ornamental terracotta-and-gold pillars framing the stage
  ctx.fillStyle = 'rgba(42, 16, 26, 0.78)';
  ctx.fillRect(leftPillarX - 10, canopyY, 20, height - canopyY);
  ctx.fillRect(rightPillarX - 10, canopyY, 20, height - canopyY);

  ctx.strokeStyle = `rgba(240, 199, 110, ${(0.18 + glow * 0.28 + beatRipple * 0.16).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(leftPillarX - 10, canopyY, 20, height - canopyY);
  ctx.strokeRect(rightPillarX - 10, canopyY, 20, height - canopyY);

  // Upper scalloped mandap canopy positioned safely below HUD metrics
  const scallopCount = Math.max(5, Math.floor(width / 64));
  const scallopW = (width + 64) / scallopCount;
  ctx.strokeStyle = `rgba(240, 199, 110, ${(0.22 + glow * 0.28 + beatRipple * 0.18).toFixed(3)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < scallopCount; i += 1) {
    const sx = -32 + i * scallopW + midShift.x * 0.4;
    ctx.moveTo(sx, canopyY);
    ctx.quadraticCurveTo(sx + scallopW * 0.5, canopyY + 14, sx + scallopW, canopyY);
  }
  ctx.stroke();

  // Hanging brass pradeep drops at scallop crests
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
  const archBaseX = -archUnit + (nearShift.x % archUnit);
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

  // Gold & alta arch trim pulsing softly with dhak beat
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

  // Hanging marigold/brass lamps nestled inside foreground arches
  for (let i = 0; i < archCount; i += 1) {
    const lx = archBaseX + (i + 0.5) * archUnit;
    const ly = ay - archBaseH * 0.8;
    const flicker = reducedMotion ? 1 : 0.88 + Math.sin(time * 4.2 + i * 1.3) * 0.12;
    ctx.fillStyle = `rgba(255, 214, 130, ${((0.24 + glow * 0.72 + beatRipple * 0.16) * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Calm dark scrim along bottom edge for HUD contrast
  const bottomScrim = ctx.createLinearGradient(0, height - 72, 0, height);
  bottomScrim.addColorStop(0, 'rgba(18, 9, 14, 0)');
  bottomScrim.addColorStop(1, 'rgba(18, 9, 14, 0.92)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 72, width, 72);

  ctx.restore();
}

/**
 * Christmas world parallax scene: aurora borealis ribbons, distant alpine snow
 * peaks, evergreen pine forest & glowing village tree, and cozy foreground
 * timber cottages with chimney smoke wisps & glowing streetlamp posts.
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
): void {
  const glow = Math.max(0, Math.min(1, illumination));
  const skyShift = computeLayerShift(parallax, 0.08, 22, 8);
  const farShift = computeLayerShift(parallax, 0.24, 28, 10);
  const midShift = computeLayerShift(parallax, 0.5, 34, 12);
  const nearShift = computeLayerShift(parallax, 0.88, 42, 14);

  ctx.save();

  // Layer 0: Winter twilight sky wash warming subtly as baubles light up
  const skyWash = ctx.createLinearGradient(0, height * 0.12, 0, height);
  skyWash.addColorStop(0, 'rgba(20, 48, 52, 0)');
  skyWash.addColorStop(0.5, `rgba(28, 72, 74, ${(0.08 + glow * 0.2).toFixed(3)})`);
  skyWash.addColorStop(0.84, `rgba(232, 190, 101, ${(0.06 + glow * 0.18).toFixed(3)})`);
  skyWash.addColorStop(1, `rgba(218, 238, 240, ${(0.1 + glow * 0.18).toFixed(3)})`);
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, height * 0.12, width, height * 0.88);

  // Subtle aurora borealis ribbon drifting gracefully across upper sky
  const auroraWave = reducedMotion ? 0 : Math.sin(time * 0.45) * 14;
  const auroraGrad = ctx.createLinearGradient(0, height * 0.06, width, height * 0.34);
  auroraGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
  auroraGrad.addColorStop(0.32, `rgba(52, 211, 153, ${(0.11 + glow * 0.08).toFixed(3)})`);
  auroraGrad.addColorStop(0.65, `rgba(110, 231, 183, ${(0.08 + glow * 0.07).toFixed(3)})`);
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

  drawNightStars(ctx, width, height, skyShift, time, reducedMotion, '#EAF6F5', 32);

  // Layer 1: Distant moonlit snow-dusted alpine peaks
  const peakUnitW = Math.max(320, Math.min(480, width * 0.95));
  const peakCopies = Math.ceil(width / peakUnitW) + 2;
  const peakBaseX = -peakUnitW + (farShift.x % peakUnitW);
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

    // Moonlit snow-cap highlights along peak ridges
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

  // Layer 2: Mid-ground village Christmas tree (for finale / menus) + snowy hills + pines
  if (isTreeFinale || !showBoard) {
    const tcx = width * 0.5 + midShift.x * 0.65;
    const baseY = height - 86 + midShift.y * 0.5;
    const treeH = showBoard ? Math.min(height * 0.64, 520) : Math.min(height * 0.48, 360);
    const halfW = Math.min(width * 0.34, treeH * 0.42);

    ctx.fillStyle = `rgba(14, 42, 36, ${showBoard ? 0.5 : 0.36})`;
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

  // Layer 3: Foreground snowy cottages, snow-laden pines, streetlamps & smoke wisps
  const unitW = Math.max(240, Math.min(360, width * 0.82));
  const copies = Math.ceil(width / unitW) + 2;
  const baseX = -unitW + (nearShift.x % unitW);
  const ground = height - 46 + nearShift.y * 0.6;

  for (let c = 0; c < copies; c += 1) {
    const ox = baseX + c * unitW;
    const s = unitW / 320;

    // Pine helper with snow-trimmed tips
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

      // Subtle snow dusting on upper boughs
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

    // Cottage helper with chimney smoke & glowing mullioned windows
    const drawCottage = (hx: number, hw: number, hh: number, winOffsets: number[], chimney: boolean) => {
      const hy = ground - hh;
      ctx.fillStyle = '#132024';
      ctx.fillRect(hx, hy, hw, hh + 12);

      // Pitched roof
      ctx.beginPath();
      ctx.moveTo(hx - 6 * s, hy + 2);
      ctx.lineTo(hx + hw * 0.5, hy - 22 * s);
      ctx.lineTo(hx + hw + 6 * s, hy + 2);
      ctx.closePath();
      ctx.fill();

      // Chimney & soft curling smoke wisp
      if (chimney) {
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

      // Thick snow-cap ridge
      ctx.strokeStyle = `rgba(235, 246, 248, ${(0.38 + glow * 0.24).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx - 5 * s, hy + 1);
      ctx.lineTo(hx + hw * 0.5, hy - 22 * s);
      ctx.lineTo(hx + hw + 5 * s, hy + 1);
      ctx.stroke();

      // Warm mullioned windows brightening as baubles light up
      for (const wx of winOffsets) {
        const flicker = reducedMotion ? 1 : 0.9 + Math.sin(time * 3.1 + wx + c) * 0.1;
        ctx.fillStyle = `rgba(255, 214, 128, ${((0.3 + glow * 0.7) * flicker).toFixed(3)})`;
        ctx.fillRect(hx + wx * s, hy + 10 * s, 7 * s, 9 * s);
      }
    };

    drawCottage(ox + 64 * s, 48 * s, 32 * s, [10, 30], true);
    drawCottage(ox + 152 * s, 56 * s, 38 * s, [10, 25, 40], false);
    drawCottage(ox + 230 * s, 42 * s, 28 * s, [17], true);

    // Vintage snow-draped streetlamp glowing along the lane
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

  // Calm dark scrim along bottom edge for HUD legibility
  const bottomScrim = ctx.createLinearGradient(0, height - 72, 0, height);
  bottomScrim.addColorStop(0, 'rgba(9, 18, 21, 0)');
  bottomScrim.addColorStop(1, 'rgba(9, 18, 21, 0.94)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height - 72, width, 72);

  ctx.restore();
}
