// Storm Surge set-piece subsystem: tempest indigo palette, slanted rain sheets,
// deterministic woodblock lightning bolts, surge overdrive charge, and x2 score multiplier.
import { COLORS, STAGE } from './constants.js';

export const STORM_SURGE_MULTIPLIER = 2;
export const STORM_SURGE_DURATION = 9.5;
export const STORM_SURGE_TENSION_BOOST = 1.45;

export const STORM_SURGE_PALETTE = {
  name: 'STORM SURGE',
  skyTop: '#0b1424',
  skyMid: '#15293f',
  skyLow: '#2b3d54',
  sunColor: '#d9ecff',
  sunHalo: 'rgba(116, 206, 255, 0.24)',
  cloudFill: '#24364d',
  cloudShade: '#111d2e',
  seaFar: '#16293d',
  seaNear: '#0c1928',
  harbourBack: '#17202e',
  harbourFront: '#2f2936',
  roofAccent: '#1f1924',
  lighthouseBody: '#dce5eb',
  lighthouseStripe: '#cf3428',
  parapetStone: '#20222b',
  parapetTrim: '#f0be52',
  ink: '#090b10',
  isNight: true,
  isSurge: true,
};

export function createStormSurgeState() {
  return {
    active: false,
    waveForced: false,
    timer: 0,
    maxDuration: STORM_SURGE_DURATION,
    charge: 0,
    flashAlpha: 0,
    boltCooldown: 0.9,
    bolts: [],
  };
}

export function buildLightningSegments(startX, startY, endX, endY, rng, jaggedness = 34) {
  const pts = [{ x: startX, y: startY }];
  const steps = 6;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const baseX = startX + (endX - startX) * t;
    const baseY = startY + (endY - startY) * t;
    const offset = (rng ? rng.range(-1, 1) : Math.sin(i * 2.1)) * jaggedness;
    pts.push({ x: baseX + offset, y: baseY });
  }
  pts.push({ x: endX, y: endY });

  // Secondary fork splitting off mid-bolt for unmistakable woodblock silhouette.
  const forkStart = pts[2];
  const forkDir = endX >= startX ? 1 : -1;
  const fork = [
    { x: forkStart.x, y: forkStart.y },
    { x: forkStart.x + forkDir * 38, y: forkStart.y + 52 },
    { x: forkStart.x + forkDir * 68, y: forkStart.y + 114 },
  ];
  return { main: pts, fork };
}

export function spawnSurgeBolt(surge, rng, customX = null) {
  const startX = customX !== null ? customX : rng.range(160, STAGE.width - 160);
  const startY = STAGE.hudHeight + 18;
  const endX = startX + (rng ? rng.range(-115, 115) : -55);
  const endY = STAGE.parapetY - 98;
  const geom = buildLightningSegments(startX, startY, endX, endY, rng, 36);
  surge.bolts.push({
    main: geom.main,
    fork: geom.fork,
    ttl: 0.42,
    maxTtl: 0.42,
  });
  surge.flashAlpha = Math.max(surge.flashAlpha, 0.24);
}

export function activateStormSurge(state, duration = STORM_SURGE_DURATION, waveForced = false, rng = null) {
  const surge = state.stormSurge;
  const wasActive = surge.active;
  surge.active = true;
  surge.waveForced = waveForced || surge.waveForced;
  surge.maxDuration = Math.max(duration, STORM_SURGE_DURATION);
  surge.timer = waveForced ? Math.max(surge.timer, duration) : duration;
  surge.charge = 100;
  surge.flashAlpha = 0.26;
  if (rng && surge.bolts.length === 0) {
    spawnSurgeBolt(surge, rng, STAGE.width * 0.28);
  }
  return !wasActive;
}

export function addStormSurgeCharge(state, amount, rng) {
  const surge = state.stormSurge;
  if (surge.active) {
    if (!surge.waveForced) {
      surge.timer = Math.min(surge.maxDuration, surge.timer + amount * 0.045);
    }
    return false;
  }
  surge.charge = Math.min(100, surge.charge + amount);
  if (surge.charge >= 100) {
    return activateStormSurge(state, STORM_SURGE_DURATION, false, rng);
  }
  return false;
}

export function updateStormSurge(state, dt, rng) {
  const surge = state.stormSurge;
  if (surge.flashAlpha > 0) {
    surge.flashAlpha = Math.max(0, surge.flashAlpha - dt * 0.9);
  }

  for (let i = surge.bolts.length - 1; i >= 0; i -= 1) {
    surge.bolts[i].ttl -= dt;
    if (surge.bolts[i].ttl <= 0) surge.bolts.splice(i, 1);
  }

  if (!surge.active) return;

  if (!surge.waveForced) {
    surge.timer = Math.max(0, surge.timer - dt);
    surge.charge = (surge.timer / Math.max(1, surge.maxDuration)) * 100;
    if (surge.timer <= 0) {
      surge.active = false;
      surge.charge = 0;
      return;
    }
  }

  surge.boltCooldown -= dt;
  if (surge.boltCooldown <= 0) {
    spawnSurgeBolt(surge, rng);
    surge.boltCooldown = rng.range(1.1, 2.2);
  }
}

export function drawStormSurgeAtmosphere(ctx, state) {
  const surge = state.stormSurge;
  if (!surge || !surge.active) return;

  ctx.save();

  // Brief bright storm-cloud flash during lightning discharges.
  if (surge.flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(182, 230, 255, ${surge.flashAlpha.toFixed(3)})`;
    ctx.fillRect(-24, STAGE.hudHeight - 24, STAGE.width + 48, STAGE.parapetY - STAGE.hudHeight + 48);
  }

  // Slanted woodblock rain sheets driven by the coastal gale!
  const windDir = state.waveSpec.wind >= 0 ? 1 : -1;
  const slant = windDir * 34;
  ctx.strokeStyle = 'rgba(184, 224, 255, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 64; i += 1) {
    const seedX = (i * 97 + state.elapsed * 420 * windDir) % (STAGE.width + 160);
    const rx = ((seedX + STAGE.width + 160) % (STAGE.width + 160)) - 80;
    const seedY = (i * 61 + state.elapsed * 680) % (STAGE.parapetY - STAGE.hudHeight + 60);
    const ry = STAGE.hudHeight + seedY - 30;
    const len = 24 + (i % 3) * 10;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + slant * (len / 42), ry + len);
  }
  ctx.stroke();

  // Bold foreground rain streaks for crisp graphic depth.
  ctx.strokeStyle = 'rgba(235, 246, 255, 0.48)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < 22; i += 1) {
    const seedX = (i * 151 + 43 + state.elapsed * 560 * windDir) % (STAGE.width + 180);
    const rx = ((seedX + STAGE.width + 180) % (STAGE.width + 180)) - 90;
    const seedY = (i * 89 + 27 + state.elapsed * 860) % (STAGE.parapetY - STAGE.hudHeight + 60);
    const ry = STAGE.hudHeight + seedY - 30;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + slant * 0.9, ry + 38);
  }
  ctx.stroke();

  // Jagged electric-brass woodblock lightning bolts!
  for (let b = 0; b < surge.bolts.length; b += 1) {
    const bolt = surge.bolts[b];
    const alpha = Math.min(1, bolt.ttl / Math.min(0.18, bolt.maxTtl));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const strokePath = (pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    };

    // Outer cyan-gold electric aura.
    ctx.strokeStyle = 'rgba(102, 224, 255, 0.45)';
    ctx.lineWidth = 18;
    strokePath(bolt.main);
    ctx.lineWidth = 10;
    strokePath(bolt.fork);

    // Inked woodblock contour.
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 10;
    strokePath(bolt.main);
    ctx.lineWidth = 6.5;
    strokePath(bolt.fork);

    // Electric amber-gold inner bolt.
    ctx.strokeStyle = '#ffe566';
    ctx.lineWidth = 5.5;
    strokePath(bolt.main);
    ctx.lineWidth = 3.5;
    strokePath(bolt.fork);

    // White hot core.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    strokePath(bolt.main);
    strokePath(bolt.fork);
    ctx.restore();
  }

  // Subtle electric cyan-gold storm border sheen around the playfield.
  const borderGrad = ctx.createLinearGradient(0, STAGE.hudHeight, 0, STAGE.parapetY);
  borderGrad.addColorStop(0, 'rgba(72, 198, 255, 0.14)');
  borderGrad.addColorStop(0.5, 'rgba(72, 198, 255, 0)');
  borderGrad.addColorStop(1, 'rgba(255, 208, 72, 0.14)');
  ctx.fillStyle = borderGrad;
  ctx.fillRect(0, STAGE.hudHeight, STAGE.width, STAGE.parapetY - STAGE.hudHeight);

  ctx.restore();
}
