// Bold hand-inked maritime woodblock & gouache sprite painters: Saltport Harbour backdrop,
// brass parapet reel carts, Red Swallow war-kite, 6 clockwork rook types, Iron Albatross boss,
// Wind-Crest medallions, projectiles, and crisp crimson telegraph geometry.
import { COLORS, KITE_TUNING, STAGE, UI_FONT } from './constants.js';
import { ROOK_ARCHETYPES } from './waves.js';

function traceCloudPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-76, 18);
  ctx.bezierCurveTo(-84, -8, -52, -26, -24, -18);
  ctx.bezierCurveTo(-10, -44, 34, -44, 46, -16);
  ctx.bezierCurveTo(72, -22, 92, -2, 82, 18);
  ctx.closePath();
}

function drawCloudBank(ctx, cx, cy, scale, fill, shade, ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  traceCloudPath(ctx);
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(-90, 9);
  ctx.quadraticCurveTo(0, 14, 92, 7);
  ctx.lineTo(92, 24);
  ctx.lineTo(-90, 24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  traceCloudPath(ctx);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2 / scale;
  ctx.stroke();
  ctx.restore();
}

export function drawHarbourBackdrop(ctx, state, palette) {
  // Overdraw backdrop by 24px horizontally & vertically so camera shake never reveals an empty border.
  const skyGrad = ctx.createLinearGradient(0, STAGE.hudHeight, 0, STAGE.parapetY);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.55, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyLow);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-24, STAGE.hudHeight - 24, STAGE.width + 48, STAGE.parapetY - STAGE.hudHeight + 48);

  // Subtle deterministic coastal starfield when rendering dark Storm Dusk / night skies.
  if (palette.isNight) {
    ctx.save();
    for (let i = 0; i < 32; i += 1) {
      const sx = ((i * 197 + 53) % (STAGE.width - 40)) + 20;
      const sy = STAGE.hudHeight + 18 + ((i * 113 + 29) % 340);
      const twinkle = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(state.elapsed * 2.2 + i * 1.7));
      const r = i % 5 === 0 ? 2.1 : 1.3;
      ctx.fillStyle = i % 7 === 0
        ? `rgba(255, 232, 162, ${twinkle.toFixed(2)})`
        : `rgba(218, 236, 255, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun or Storm Moon disc with luminous radial woodblock halo.
  const sunX = palette.isNight ? 196 : 980;
  const sunY = palette.isNight ? 202 : 210;
  if (palette.isNight) {
    const outerGlow = ctx.createRadialGradient(sunX, sunY, 36, sunX, sunY, 165);
    outerGlow.addColorStop(0, palette.sunHalo);
    outerGlow.addColorStop(0.55, 'rgba(255, 224, 140, 0.12)');
    outerGlow.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 165, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = palette.sunHalo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 96, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = palette.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gentle scrolling coastal clouds.
  const drift = (state.elapsed * 9) % (STAGE.width + 260);
  const clouds = [
    { x: 180, y: 175, s: 1.05 },
    { x: 540, y: 146, s: 0.85 },
    { x: 890, y: 185, s: 1.15 },
    { x: 1180, y: 155, s: 0.9 },
  ];
  for (let i = 0; i < clouds.length; i += 1) {
    const c = clouds[i];
    const x = ((c.x + drift) % (STAGE.width + 260)) - 130;
    drawCloudBank(ctx, x, c.y, c.s, palette.cloudFill, palette.cloudShade, palette.ink);
  }

  // Subtle crosswind ribbons in mid-sky when gale wind is active.
  if (Math.abs(state.waveSpec.wind) >= 12) {
    const dir = Math.sign(state.waveSpec.wind);
    ctx.save();
    ctx.strokeStyle = palette.isNight ? 'rgba(247, 232, 185, 0.22)' : 'rgba(255, 252, 238, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const y = 135 + i * 56;
      const offset = ((state.elapsed * (120 + i * 18) * dir + i * 210) % (STAGE.width + 240) + (STAGE.width + 240)) % (STAGE.width + 240) - 120;
      ctx.beginPath();
      ctx.moveTo(offset, y);
      ctx.quadraticCurveTo(offset + 45 * dir, y - 8, offset + 92 * dir, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Distant Saltport bay water & rolling wave bands (overdrawn horizontally for camera shake).
  const horizonY = 524;
  ctx.fillStyle = palette.seaFar;
  ctx.fillRect(-24, horizonY, STAGE.width + 48, 62);
  ctx.fillStyle = palette.seaNear;
  ctx.fillRect(-24, horizonY + 46, STAGE.width + 48, STAGE.parapetY - (horizonY + 46) + 24);

  // Crisp woodblock water wave highlights.
  ctx.strokeStyle = palette.isNight ? 'rgba(245, 218, 140, 0.26)' : 'rgba(255, 248, 224, 0.42)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const wy = horizonY + 14 + row * 24;
    for (let col = 0; col < 10; col += 1) {
      const wx = ((col * 145 + row * 48 + Math.sin(state.elapsed * 1.6 + row) * 14) % STAGE.width);
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 24, wy - 4, wx + 48, wy);
      ctx.stroke();
    }
  }

  // Headland silhouette behind town with woodblock sunlit facets & fluttering coastal pennants.
  ctx.fillStyle = palette.harbourBack;
  ctx.beginPath();
  ctx.moveTo(-24, horizonY + 18);
  ctx.lineTo(130, 482);
  ctx.lineTo(310, 498);
  ctx.lineTo(445, horizonY + 18);
  ctx.lineTo(945, horizonY + 18);
  ctx.lineTo(1065, 470);
  ctx.lineTo(STAGE.width + 24, 484);
  ctx.lineTo(STAGE.width + 24, STAGE.parapetY + 24);
  ctx.lineTo(-24, STAGE.parapetY + 24);
  ctx.closePath();
  ctx.fill();

  // Warm sunlit headland highlight ridges.
  ctx.fillStyle = palette.isNight ? 'rgba(98, 120, 148, 0.28)' : 'rgba(247, 224, 178, 0.28)';
  ctx.beginPath();
  ctx.moveTo(130, 482);
  ctx.lineTo(205, 514);
  ctx.lineTo(310, 498);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1065, 470);
  ctx.lineTo(1140, 518);
  ctx.lineTo(1280, 484);
  ctx.closePath();
  ctx.fill();

  // Harbour sea-wall arches along the bayfront between town flanks.
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2;
  ctx.fillStyle = palette.isNight ? '#212b38' : '#736560';
  ctx.fillRect(320, 616, 620, 26);
  ctx.strokeRect(320, 616, 620, 26);
  ctx.fillStyle = palette.seaNear;
  for (let ax = 352; ax <= 890; ax += 66) {
    ctx.beginPath();
    ctx.arc(ax, 642, 16, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }

  // Saltport striped coastal lighthouse on right headland!
  const lhX = 1138;
  const lhBaseY = 582;
  if (palette.isNight) {
    // Sweeping golden lighthouse searchlight cone across stormy twilight sky!
    ctx.save();
    ctx.translate(lhX, lhBaseY - 122);
    const sweep = -2.75 + Math.sin(state.elapsed * 0.75) * 0.22;
    ctx.rotate(sweep);
    const beamGrad = ctx.createLinearGradient(0, 0, 560, 0);
    beamGrad.addColorStop(0, 'rgba(255, 232, 150, 0.42)');
    beamGrad.addColorStop(1, 'rgba(255, 232, 150, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(560, -86);
    ctx.lineTo(560, 86);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(lhX - 24, lhBaseY);
  ctx.lineTo(lhX - 15, lhBaseY - 112);
  ctx.lineTo(lhX + 15, lhBaseY - 112);
  ctx.lineTo(lhX + 24, lhBaseY);
  ctx.closePath();
  ctx.fillStyle = palette.lighthouseBody;
  ctx.fill();
  // Red maritime bands on lighthouse.
  ctx.fillStyle = palette.lighthouseStripe;
  ctx.fillRect(lhX - 21, lhBaseY - 34, 42, 18);
  ctx.fillRect(lhX - 18, lhBaseY - 76, 36, 18);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(lhX - 24, lhBaseY);
  ctx.lineTo(lhX - 15, lhBaseY - 112);
  ctx.lineTo(lhX + 15, lhBaseY - 112);
  ctx.lineTo(lhX + 24, lhBaseY);
  ctx.closePath();
  ctx.stroke();

  // Lighthouse lantern dome + warm luminous lantern glow at dusk/night!
  if (palette.isNight) {
    const lhGlow = ctx.createRadialGradient(lhX, lhBaseY - 121, 6, lhX, lhBaseY - 121, 56);
    lhGlow.addColorStop(0, 'rgba(255, 232, 138, 0.65)');
    lhGlow.addColorStop(1, 'rgba(255, 232, 138, 0)');
    ctx.fillStyle = lhGlow;
    ctx.beginPath();
    ctx.arc(lhX, lhBaseY - 121, 56, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe585';
  ctx.fillRect(lhX - 12, lhBaseY - 130, 24, 18);
  ctx.strokeRect(lhX - 12, lhBaseY - 130, 24, 18);
  ctx.fillStyle = palette.lighthouseStripe;
  ctx.beginPath();
  ctx.moveTo(lhX - 16, lhBaseY - 130);
  ctx.lineTo(lhX, lhBaseY - 148);
  ctx.lineTo(lhX + 16, lhBaseY - 130);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Terracotta Saltport harbour cottages along left & right flanks (low so playfield stays clean).
  const houses = [
    { x: 24, w: 68, h: 66, roof: 24 },
    { x: 96, w: 58, h: 52, roof: 20 },
    { x: 158, w: 74, h: 74, roof: 26 },
    { x: 238, w: 62, h: 50, roof: 18 },
    { x: 960, w: 64, h: 56, roof: 20 },
    { x: 1028, w: 70, h: 64, roof: 24 },
    { x: 1185, w: 76, h: 60, roof: 22 },
  ];
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = palette.ink;
  for (let i = 0; i < houses.length; i += 1) {
    const h = houses[i];
    const baseY = STAGE.parapetY;
    const altWall = palette.isNight ? '#262d3f' : palette.lighthouseBody;
    ctx.fillStyle = i % 2 === 0 ? palette.harbourFront : altWall;
    ctx.fillRect(h.x, baseY - h.h, h.w, h.h);
    ctx.strokeRect(h.x, baseY - h.h, h.w, h.h);
    ctx.fillStyle = palette.roofAccent;
    ctx.beginPath();
    ctx.moveTo(h.x - 6, baseY - h.h);
    ctx.lineTo(h.x + h.w * 0.5, baseY - h.h - h.roof);
    ctx.lineTo(h.x + h.w + 6, baseY - h.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lit coastal windows with warm evening lantern bloom on dark palettes!
    if (palette.isNight) {
      const wx1 = h.x + 20;
      const wx2 = h.x + h.w - 20;
      const wy = baseY - h.h + 24;
      ctx.fillStyle = 'rgba(255, 214, 96, 0.24)';
      ctx.beginPath();
      ctx.arc(wx1, wy, 15, 0, Math.PI * 2);
      ctx.arc(wx2, wy, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = palette.isNight ? '#ffe278' : '#3a3438';
    ctx.fillRect(h.x + 14, baseY - h.h + 16, 12, 16);
    ctx.fillRect(h.x + h.w - 26, baseY - h.h + 16, 12, 16);
  }

  // Two small moored harbour boats in bay center.
  const boats = [520, 745];
  for (let i = 0; i < boats.length; i += 1) {
    const bx = boats[i] + Math.sin(state.elapsed * 1.4 + i) * 5;
    const by = 602;
    ctx.fillStyle = palette.lighthouseBody;
    ctx.beginPath();
    ctx.moveTo(bx, by - 28);
    ctx.lineTo(bx + 18, by - 4);
    ctx.lineTo(bx, by - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.roofAccent;
    ctx.beginPath();
    ctx.moveTo(bx - 18, by - 2);
    ctx.lineTo(bx + 22, by - 2);
    ctx.lineTo(bx + 14, by + 9);
    ctx.lineTo(bx - 12, by + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Saltport stone parapet & brass reel track (overdrawn horizontally for shake)!
  const parapetH = STAGE.height - STAGE.controlBarHeight - STAGE.parapetY + 24;
  ctx.fillStyle = palette.parapetStone;
  ctx.fillRect(-24, STAGE.parapetY, STAGE.width + 48, parapetH);
  // Stone blocks texture lines.
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-24, STAGE.parapetY);
  ctx.lineTo(STAGE.width + 24, STAGE.parapetY);
  ctx.stroke();
  for (let x = 0; x < STAGE.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, STAGE.parapetY);
    ctx.lineTo(x, STAGE.parapetY + parapetH);
    ctx.stroke();
  }
  // Brass rail track across parapet.
  ctx.fillStyle = palette.parapetTrim;
  ctx.fillRect(58, STAGE.parapetY + 12, STAGE.width - 116, 8);
  ctx.strokeRect(58, STAGE.parapetY + 12, STAGE.width - 116, 8);
}

export function drawReelCart(ctx, x, y, spin, snapped, isTwin) {
  ctx.save();
  ctx.translate(x, y + 6);
  // Cart chassis.
  ctx.fillStyle = isTwin ? COLORS.gold : '#c98d36';
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-24, -8, 48, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Spoked brass spool wheel.
  ctx.save();
  ctx.translate(0, -10);
  ctx.rotate(spin);
  ctx.fillStyle = snapped ? '#fff5ba' : '#e8be63';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -12, Math.sin(a) * -12);
    ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Small rail wheels.
  ctx.fillStyle = '#332d30';
  ctx.beginPath();
  ctx.arc(-14, 14, 5, 0, Math.PI * 2);
  ctx.arc(14, 14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGlassStrings(ctx, state, isDark = false) {
  const k = state.kite;
  const snapped = k.snapTimer > 0;
  const wide = k.galeEdgeTimer > 0;
  const surging = Boolean(state.stormSurge && state.stormSurge.active);
  const hasTarget = state.enemies.some((e) => e.onString) || (state.boss && state.boss.onString);

  for (let i = 0; i < state.strings.length; i += 1) {
    const seg = state.strings[i];
    ctx.save();
    if (snapped) {
      // Blazing razor-gold / storm-electric glass blade with luminous outer halo on dark skies!
      if (isDark) {
        ctx.strokeStyle = surging
          ? 'rgba(76, 214, 255, 0.28)'
          : wide
            ? 'rgba(92, 245, 178, 0.26)'
            : 'rgba(255, 214, 68, 0.34)';
        ctx.lineWidth = wide ? 54 : 38;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(seg.ax, seg.ay);
        ctx.lineTo(seg.bx, seg.by);
        ctx.stroke();
      }

      const glowW = wide ? 34 : 22;
      ctx.strokeStyle = surging
        ? 'rgba(76, 214, 255, 0.52)'
        : wide
          ? 'rgba(54, 232, 152, 0.44)'
          : 'rgba(255, 212, 62, 0.56)';
      ctx.lineWidth = glowW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.lineTo(seg.bx, seg.by);
      ctx.stroke();

      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = wide ? 11 : 8.5;
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.lineTo(seg.bx, seg.by);
      ctx.stroke();

      ctx.strokeStyle = surging ? COLORS.surgeCyan : wide ? '#88fac0' : COLORS.stringSnap;
      ctx.lineWidth = wide ? 7.5 : 5.5;
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.lineTo(seg.bx, seg.by);
      ctx.stroke();

      ctx.strokeStyle = COLORS.stringCore;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.lineTo(seg.bx, seg.by);
      ctx.stroke();
    } else {
      // Slightly taut curved kite string; gleams gold/cyan whenever a rook crosses or Storm Surge charges it!
      const midX = (seg.ax + seg.bx) * 0.5 + (k.vx * -0.025);
      const midY = (seg.ay + seg.by) * 0.5 + 16;

      if (isDark && (hasTarget || surging)) {
        ctx.strokeStyle = surging ? 'rgba(76, 214, 255, 0.34)' : 'rgba(255, 214, 72, 0.32)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(seg.ax, seg.ay);
        ctx.quadraticCurveTo(midX, midY, seg.bx, seg.by);
        ctx.stroke();
      }

      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = hasTarget || surging ? 6 : 4.5;
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.quadraticCurveTo(midX, midY, seg.bx, seg.by);
      ctx.stroke();

      ctx.strokeStyle = surging ? COLORS.surgeCyan : hasTarget ? COLORS.stringSnap : COLORS.stringIdle;
      ctx.lineWidth = hasTarget || surging ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.moveTo(seg.ax, seg.ay);
      ctx.quadraticCurveTo(midX, midY, seg.bx, seg.by);
      ctx.stroke();
    }
    ctx.restore();

    drawReelCart(ctx, seg.ax, seg.ay, state.reel.spin, snapped, state.strings.length > 1);
  }
}

export function drawPlayerKite(ctx, kite, elapsed, isDark = false) {
  const blinkOff = kite.invuln > 0 && Math.floor(kite.invuln * 14) % 2 === 0;

  // Flowing white-and-gold silk ribbon tail with bow ties.
  if (!blinkOff && kite.tailPoints.length > 1) {
    ctx.save();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(kite.tailPoints[0].x, kite.tailPoints[0].y);
    for (let i = 1; i < kite.tailPoints.length; i += 1) {
      ctx.lineTo(kite.tailPoints[i].x, kite.tailPoints[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = COLORS.playerTail;
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let i = 2; i < kite.tailPoints.length; i += 2) {
      const p = kite.tailPoints[i];
      ctx.fillStyle = i % 4 === 0 ? COLORS.playerCore : COLORS.playerWing;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y - 3);
      ctx.lineTo(p.x + 8, p.y + 3);
      ctx.lineTo(p.x + 8, p.y - 3);
      ctx.lineTo(p.x - 8, p.y + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Close-Graze Halo ring (pulses bright gold on graze!) + luminous kite aura on dark dusk skies.
  ctx.save();
  ctx.translate(kite.x, kite.y);
  if (isDark) {
    const kiteGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, 68);
    kiteGlow.addColorStop(0, kite.grazeFlash > 0 ? 'rgba(255, 224, 96, 0.42)' : 'rgba(76, 214, 255, 0.36)');
    kiteGlow.addColorStop(0.55, 'rgba(44, 163, 189, 0.14)');
    kiteGlow.addColorStop(1, 'rgba(44, 163, 189, 0)');
    ctx.fillStyle = kiteGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
  }
  const grazeAlpha = kite.grazeFlash > 0 ? 0.95 : isDark ? 0.42 : 0.24;
  ctx.strokeStyle = kite.grazeFlash > 0 ? '#ffe052' : isDark ? 'rgba(104, 224, 255, 0.72)' : 'rgba(21, 114, 140, 0.45)';
  ctx.lineWidth = kite.grazeFlash > 0 ? 3.8 : 2.0;
  ctx.setLineDash(kite.grazeFlash > 0 ? [] : [7, 7]);
  ctx.globalAlpha = grazeAlpha;
  ctx.beginPath();
  ctx.arc(0, 0, KITE_TUNING.grazeRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Optional Silk-Shield ward ring.
  if (kite.shieldActive) {
    ctx.strokeStyle = COLORS.azure;
    ctx.fillStyle = 'rgba(45, 139, 224, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 36 + Math.sin(elapsed * 7) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Optional Gale-Edge emerald aura.
  if (kite.galeEdgeTimer > 0) {
    ctx.strokeStyle = COLORS.emerald;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 42, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
  }

  if (!blinkOff) {
    ctx.rotate(kite.tilt);

    // Swept cobalt-teal war-kite wings (bold iconic silhouette).
    ctx.fillStyle = COLORS.playerBody;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(32, -4);
    ctx.lineTo(18, 22);
    ctx.lineTo(0, 12);
    ctx.lineTo(-18, 22);
    ctx.lineTo(-32, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright aqua-gold wing panels.
    ctx.fillStyle = COLORS.playerWing;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(24, -4);
    ctx.lineTo(0, 7);
    ctx.lineTo(-24, -4);
    ctx.closePath();
    ctx.fill();

    // Bamboo cross-spars.
    ctx.strokeStyle = COLORS.parchment;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(0, 12);
    ctx.moveTo(-29, -4);
    ctx.lineTo(29, -4);
    ctx.stroke();

    // Crisp gold diamond core (exact fair hurtbox!).
    ctx.fillStyle = kite.snapTimer > 0 ? COLORS.white : COLORS.playerCore;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawRook(ctx, enemy, elapsed, showTags = true, isDark = false) {
  const spec = ROOK_ARCHETYPES[enemy.type];
  const flap = Math.sin(enemy.phase * 1.4) * 7;

  // Draw crisp crimson attack telegraphs BEFORE the rook body so danger lanes pop immediately!
  if (enemy.telegraph && enemy.aiState === 'telegraph') {
    const t = enemy.telegraph;
    ctx.save();
    if (isDark) {
      ctx.strokeStyle = 'rgba(255, 72, 48, 0.28)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(enemy.x + t.ux * 520, enemy.y + t.uy * 520);
      ctx.stroke();
    }
    ctx.strokeStyle = isDark ? '#ff5138' : COLORS.telegraph;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(enemy.x + t.ux * 520, enemy.y + t.uy * 520);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pulsing lock-on ring around telegraphing striker.
    const ringR = enemy.radius + 14 - t.progress * 8;
    ctx.strokeStyle = '#ff4d2e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Compact clamped warning tag above striker during live play (hidden behind Game Over / Title overlays).
    if (showTags) {
      const tagText = enemy.type === 'saw_shrike' ? 'CROSS-SLASH!' : 'DIVE LOCK!';
      ctx.font = `900 11px ${UI_FONT}`;
      const tagW = Math.ceil(ctx.measureText(tagText).width) + 14;
      const tagH = 19;
      const tagX = Math.max(12, Math.min(STAGE.width - tagW - 12, enemy.x - tagW * 0.5));
      const tagY = Math.max(STAGE.hudHeight + 44, Math.min(STAGE.parapetY - tagH - 12, enemy.y - enemy.radius - 30));
      ctx.fillStyle = '#b81d18';
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tagX, tagY, tagW, tagH, 4);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.parchment;
      ctx.fillText(tagText, tagX + tagW * 0.5, tagY + tagH * 0.5 + 0.5);
    }
    ctx.restore();
  }

  // Subtle amber blast-ring indicator around armoured Lantern Bombers so their threat zone reads instantly.
  if (enemy.type === 'lantern_bomber') {
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 159, 46, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius + 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Subtle luminous threat glow behind rooks on dark dusk skies so silhouettes pop crisply!
  if (isDark) {
    ctx.save();
    const glowR = enemy.radius + 18;
    const g = ctx.createRadialGradient(enemy.x, enemy.y, 4, enemy.x, enemy.y, glowR);
    const tint = enemy.type === 'lantern_bomber'
      ? 'rgba(255, 184, 56, 0.34)'
      : enemy.type === 'cinder_gull'
        ? 'rgba(255, 128, 48, 0.28)'
        : 'rgba(255, 74, 52, 0.26)';
    g.addColorStop(0, tint);
    g.addColorStop(1, 'rgba(255, 74, 52, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const flash = enemy.hurtFlash > 0;

  if (enemy.type === 'iron_rook') {
    ctx.scale(enemy.facing, 1);
    ctx.fillStyle = flash ? COLORS.white : spec.wingColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(2, -16 - flap);
    ctx.lineTo(-24, -12 - flap * 0.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-24, 12 + flap * 0.5);
    ctx.lineTo(2, 16 + flap);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? COLORS.white : spec.bodyColor;
    ctx.beginPath();
    ctx.ellipse(2, 0, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing brass eye & beak.
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.arc(10, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.type === 'talon_diver') {
    const angle = enemy.aiState === 'dive'
      ? Math.atan2(enemy.vy, enemy.vx)
      : enemy.telegraph
        ? Math.atan2(enemy.telegraph.uy, enemy.telegraph.ux)
        : Math.PI * 0.5;
    ctx.rotate(angle);
    ctx.fillStyle = flash ? COLORS.white : spec.bodyColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-14, -22);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-14, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-2, -6);
    ctx.lineTo(-2, 6);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.type === 'cinder_gull') {
    ctx.scale(enemy.facing, 1);
    ctx.fillStyle = flash ? COLORS.white : spec.wingColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -4 - flap * 0.7);
    ctx.quadraticCurveTo(-8, -24 - flap, 10, -6);
    ctx.lineTo(28, -2);
    ctx.lineTo(14, 10);
    ctx.lineTo(-22, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing ember pod beneath belly.
    ctx.fillStyle = '#ff5722';
    ctx.beginPath();
    ctx.arc(2, 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.arc(2, 13, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.type === 'saw_shrike') {
    // Spinning serrated blade ring!
    ctx.save();
    ctx.rotate(elapsed * 9);
    ctx.fillStyle = flash ? COLORS.white : spec.wingColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const teeth = 8;
    for (let i = 0; i < teeth * 2; i += 1) {
      const a = (i * Math.PI) / teeth;
      const r = i % 2 === 0 ? 25 : 14;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = spec.bodyColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.type === 'lantern_bomber') {
    ctx.fillStyle = flash ? COLORS.white : spec.bodyColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-24, -26, 48, 52, 14);
    ctx.fill();
    ctx.stroke();

    // Ribbed glowing lantern furnace stripes.
    ctx.fillStyle = spec.wingColor;
    ctx.fillRect(-16, -14, 32, 28);
    ctx.strokeRect(-16, -14, 32, 28);
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass top & bottom caps + 2-HP armour pips.
    ctx.fillStyle = '#33292c';
    ctx.fillRect(-14, -31, 28, 7);
    ctx.strokeRect(-14, -31, 28, 7);
    ctx.fillRect(-14, 24, 28, 7);
    ctx.strokeRect(-14, 24, 28, 7);
    for (let hp = 0; hp < enemy.maxHp; hp += 1) {
      ctx.fillStyle = hp < enemy.hp ? '#ffd84d' : '#3a2c2f';
      ctx.fillRect(-11 + hp * 13, -40, 10, 5);
      ctx.strokeRect(-11 + hp * 13, -40, 10, 5);
    }
  } else if (enemy.type === 'storm_harrier') {
    ctx.scale(enemy.facing, 1);
    ctx.fillStyle = flash ? COLORS.white : spec.wingColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-4, -20 - flap * 0.4);
    ctx.lineTo(-26, -14);
    ctx.lineTo(-10, -3);
    ctx.lineTo(-26, 14);
    ctx.lineTo(-4, 20 + flap * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Diegetic "CUT READY" gold shear reticle whenever the player's kite string crosses this rook!
  if (enemy.onString) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COLORS.stringSnap;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius + 9, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp gold cut-cross marker at exact string intersection.
    ctx.translate(enemy.stringHitX - enemy.x, enemy.stringHitY - enemy.y);
    ctx.fillStyle = COLORS.stringSnap;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawAlbatrossBoss(ctx, boss, elapsed, showTags = true, isDark = false) {
  const halfSpan = boss.wingspan * 0.5;
  const wingDip = Math.sin(boss.wingPhase) * 18;
  const flash = boss.hurtFlash > 0;

  if (isDark) {
    ctx.save();
    const bossGlow = ctx.createRadialGradient(boss.x, boss.y, 24, boss.x, boss.y, halfSpan * 1.15);
    bossGlow.addColorStop(0, 'rgba(255, 92, 54, 0.34)');
    bossGlow.addColorStop(0.55, 'rgba(255, 72, 46, 0.12)');
    bossGlow.addColorStop(1, 'rgba(255, 72, 46, 0)');
    ctx.fillStyle = bossGlow;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, halfSpan * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Telegraph radial feather-volley fan BEFORE firing!
  if (boss.telegraphArc) {
    const arc = boss.telegraphArc;
    const count = boss.volleyCount;
    const start = arc.centerAngle - arc.spread * 0.5;
    const step = count > 1 ? arc.spread / (count - 1) : 0;
    ctx.save();
    ctx.strokeStyle = COLORS.threatBright;
    ctx.lineWidth = isDark ? 2.8 : 2.5;
    ctx.setLineDash([9, 7]);
    for (let i = 0; i < count; i += 1) {
      const a = start + step * i;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y + 22);
      ctx.lineTo(boss.x + Math.cos(a) * 440, boss.y + 22 + Math.sin(a) * 440);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Crisp clamped boss volley warning pill directly beneath emitter arc (hidden in clean showcase to keep wings clear).
    if (showTags) {
      const vText = `FEATHER VOLLEY (${count})`;
      ctx.font = `900 12px ${UI_FONT}`;
      const vw = Math.ceil(ctx.measureText(vText).width) + 16;
      const vh = 20;
      const vx = Math.max(14, Math.min(STAGE.width - vw - 14, boss.x - vw * 0.5));
      const vy = Math.min(STAGE.parapetY - vh - 12, boss.y + 52);
      ctx.fillStyle = 'rgba(184, 29, 24, 0.94)';
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, 5);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.parchment;
      ctx.fillText(vText, vx + vw * 0.5, vy + vh * 0.5 + 0.5);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(boss.x, boss.y);

  // Articulated swept iron-and-vermilion wings (preserve rich silhouette even on hurtFlash!).
  ctx.fillStyle = '#2d2830';
  ctx.strokeStyle = flash ? COLORS.stringSnap : COLORS.ink;
  ctx.lineWidth = flash ? 4.5 : 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(halfSpan * 0.55, -24 + wingDip * 0.4);
  ctx.lineTo(halfSpan, -4 + wingDip);
  ctx.lineTo(halfSpan * 0.72, 24 + wingDip * 0.6);
  ctx.lineTo(36, 18);
  ctx.lineTo(18, 48);
  ctx.lineTo(0, 36);
  ctx.lineTo(-18, 48);
  ctx.lineTo(-36, 18);
  ctx.lineTo(-halfSpan * 0.72, 24 + wingDip * 0.6);
  ctx.lineTo(-halfSpan, -4 + wingDip);
  ctx.lineTo(-halfSpan * 0.55, -24 + wingDip * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Vermilion war-stripe feather plates along wing edges.
  ctx.fillStyle = flash ? '#ff7043' : COLORS.threatRed;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, -14);
  ctx.lineTo(halfSpan * 0.9, -2 + wingDip * 0.85);
  ctx.lineTo(halfSpan * 0.68, 16 + wingDip * 0.55);
  ctx.lineTo(28, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.lineTo(-halfSpan * 0.9, -2 + wingDip * 0.85);
  ctx.lineTo(-halfSpan * 0.68, 16 + wingDip * 0.55);
  ctx.lineTo(-28, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Central armoured fuselage & furnace core.
  ctx.fillStyle = '#3c3138';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Exposed brass wing-hinge gears (glow white-gold on shear hit!).
  const hinges = [-46, 46];
  for (let i = 0; i < hinges.length; i += 1) {
    ctx.save();
    ctx.translate(hinges[i], -2);
    ctx.rotate(elapsed * (i === 0 ? 4 : -4));
    ctx.fillStyle = flash ? '#fff6bd' : '#f2ba3c';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Glowing vermilion furnace visor.
  ctx.fillStyle = '#ff5733';
  ctx.beginPath();
  ctx.moveTo(-18, 6);
  ctx.lineTo(0, 22);
  ctx.lineTo(18, 6);
  ctx.lineTo(0, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff1a8';
  ctx.beginPath();
  ctx.arc(0, 7, 6, 0, Math.PI * 2);
  ctx.fill();

  if (boss.onString) {
    ctx.strokeStyle = COLORS.stringSnap;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawProjectile(ctx, proj, isDark = false) {
  ctx.save();
  ctx.translate(proj.x, proj.y);
  if (isDark) {
    const pGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    pGlow.addColorStop(0, 'rgba(255, 112, 56, 0.55)');
    pGlow.addColorStop(1, 'rgba(255, 82, 56, 0)');
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (proj.kind === 'feather') {
    const angle = Math.atan2(proj.vy, proj.vx);
    ctx.rotate(angle);
    ctx.fillStyle = COLORS.threatBright;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(3, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // High-contrast glowing ember-nut.
    ctx.fillStyle = COLORS.threatRed;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe37a';
    ctx.beginPath();
    ctx.arc(-2, -2, proj.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWindCrest(ctx, crest, elapsed) {
  ctx.save();
  ctx.translate(crest.x, crest.y + Math.sin(elapsed * 5 + crest.phase) * 4);

  // Outer glow halo.
  ctx.fillStyle = 'rgba(255, 245, 200, 0.42)';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  // Hexagonal brass medallion.
  ctx.fillStyle = crest.color;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const rx = Math.cos(a) * 20;
    const ry = Math.sin(a) * 20;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp inner white emblem.
  ctx.fillStyle = COLORS.white;
  ctx.strokeStyle = COLORS.white;
  ctx.lineWidth = 2.4;
  if (crest.id === 'gale_edge') {
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.lineTo(9, -8);
    ctx.moveTo(-9, -8);
    ctx.lineTo(9, 8);
    ctx.stroke();
  } else if (crest.id === 'storm_anchor') {
    ctx.beginPath();
    ctx.moveTo(-9, 9);
    ctx.lineTo(0, -9);
    ctx.lineTo(9, 9);
    ctx.stroke();
  } else if (crest.id === 'silk_shield') {
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(9, -4);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 11);
    ctx.lineTo(-6, 7);
    ctx.lineTo(-9, -4);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(-7, 8);
    ctx.lineTo(7, 8);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawWindCrestLabel(ctx, crest, elapsed) {
  const bobY = crest.y + Math.sin(elapsed * 5 + crest.phase) * 4;
  ctx.save();
  ctx.font = `900 12px ${UI_FONT}`;
  const textW = Math.ceil(ctx.measureText(crest.name).width);
  const pillW = textW + 16;
  const pillH = 20;
  // Strictly clamp pill inside safe screen bounds so labels NEVER clip at viewport edges!
  const px = Math.max(14, Math.min(STAGE.width - pillW - 14, crest.x - pillW * 0.5));
  const py = Math.max(STAGE.hudHeight + 48, Math.min(STAGE.parapetY - pillH - 10, bobY + 23));

  ctx.fillStyle = 'rgba(22, 31, 42, 0.94)';
  ctx.strokeStyle = crest.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, 5);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(crest.name, px + pillW * 0.5, py + pillH * 0.5 + 0.5);
  ctx.restore();
}

export function drawGoldRibbon(ctx, ribbon, isDark = false) {
  ctx.save();
  ctx.translate(ribbon.x, ribbon.y);
  if (isDark) {
    const rGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    rGlow.addColorStop(0, 'rgba(255, 224, 92, 0.65)');
    rGlow.addColorStop(1, 'rgba(255, 200, 48, 0)');
    ctx.fillStyle = rGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(Math.sin(ribbon.phase) * 0.45);
  ctx.fillStyle = COLORS.gold;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.arc(0, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
