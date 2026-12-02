// Canvas 2D compositor: aspect-fit 1280x720 scaling, camera shake, nearest-threat spotlight,
// shear bursts, particles, sprites, and maritime HUD layering.
import { ACT_PALETTES, COLORS, STAGE, STORM_DUSK_PALETTE, TWILIGHT_SQUALL_PALETTE, UI_FONT } from './constants.js';
import {
  drawCallouts,
  drawControlBar,
  drawGameOverOverlay,
  drawHeroRuleStrip,
  drawPauseOverlay,
  drawShearBanner,
  drawTitleOverlay,
  drawTopHud,
  VIEW_OVER,
  VIEW_PAUSED,
  VIEW_PLAY,
  VIEW_TITLE,
} from './hud.js';
import {
  drawAlbatrossBoss,
  drawGlassStrings,
  drawGoldRibbon,
  drawHarbourBackdrop,
  drawPlayerKite,
  drawProjectile,
  drawRook,
  drawWindCrest,
  drawWindCrestLabel,
} from './sprites.js';
import { drawStormSurgeAtmosphere, STORM_SURGE_PALETTE } from './storm-surge.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const viewport = { scale: 1, offsetX: 0, offsetY: 0, cssWidth: STAGE.width, cssHeight: STAGE.height };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(1, window.innerWidth);
    const cssH = Math.max(1, window.innerHeight);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    viewport.cssWidth = cssW;
    viewport.cssHeight = cssH;
    viewport.scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
    viewport.offsetX = (canvas.width - STAGE.width * viewport.scale) * 0.5;
    viewport.offsetY = (canvas.height - STAGE.height * viewport.scale) * 0.5;
  }

  function toStagePoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const dprX = canvas.width / rect.width;
    const dprY = canvas.height / rect.height;
    const px = (clientX - rect.left) * dprX;
    const py = (clientY - rect.top) * dprY;
    return {
      x: (px - viewport.offsetX) / viewport.scale,
      y: (py - viewport.offsetY) / viewport.scale,
    };
  }

  function drawShearBursts(state) {
    for (let i = 0; i < state.shearBursts.length; i += 1) {
      const sb = state.shearBursts[i];
      const frac = sb.ttl / sb.maxTtl;
      ctx.save();
      ctx.translate(sb.x, sb.y);
      ctx.globalAlpha = frac;
      // Dramatic inked starburst ring on shear impact!
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 6 * frac + 2;
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = sb.color;
      ctx.lineWidth = 3.5 * frac + 1;
      ctx.beginPath();
      ctx.arc(0, 0, sb.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Radiating razor slash lines.
      for (let r = 0; r < 8; r += 1) {
        const a = (r * Math.PI) / 4 + 0.25;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (sb.radius * 0.5), Math.sin(a) * (sb.radius * 0.5));
        ctx.lineTo(Math.cos(a) * (sb.radius * 1.15), Math.sin(a) * (sb.radius * 1.15));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      const alpha = Math.min(1, p.ttl / 0.25);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      if (p.shape === 'feather') {
        ctx.beginPath();
        ctx.moveTo(p.size * 1.6, 0);
        ctx.lineTo(-p.size, -p.size * 0.55);
        ctx.lineTo(-p.size * 0.5, 0);
        ctx.lineTo(-p.size, p.size * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'spark') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.3);
        ctx.lineTo(p.size * 0.6, 0);
        ctx.lineTo(0, p.size * 1.3);
        ctx.lineTo(-p.size * 0.6, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
        ctx.strokeRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      }
      ctx.restore();
    }
  }

  function drawNearestThreatSpotlight(state, showTag = true) {
    const nt = state.nearestThreat;
    if (!nt) return;
    const pulse = 1 + Math.sin(state.elapsed * 12) * 0.08;
    const r = (nt.radius + 11) * pulse;
    ctx.save();
    ctx.translate(nt.x, nt.y);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 5.4;
    const corners = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
    for (let i = 0; i < corners.length; i += 1) {
      const a = corners[i];
      ctx.beginPath();
      ctx.arc(0, 0, r, a + 0.2, a + 0.68);
      ctx.stroke();
    }
    ctx.strokeStyle = COLORS.threatBright;
    ctx.lineWidth = 2.8;
    for (let i = 0; i < corners.length; i += 1) {
      const a = corners[i];
      ctx.beginPath();
      ctx.arc(0, 0, r, a + 0.2, a + 0.68);
      ctx.stroke();
    }
    ctx.restore();

    // High-contrast clamped NEAREST THREAT tag pill keeping the eye locked on immediate danger!
    // Skip when cleanShowcase declutter is active or on Boss (which has the top Boss Armour Bar).
    if (!showTag || (state.boss && nt.label === state.boss.name)) return;
    const tag = `NEAREST: ${nt.label}`;
    ctx.save();
    ctx.font = `900 11px ${UI_FONT}`;
    const pillW = Math.ceil(ctx.measureText(tag).width) + 14;
    const pillH = 19;
    const px = Math.max(12, Math.min(STAGE.width - pillW - 12, nt.x - pillW * 0.5));
    const preferAbove = nt.y - nt.radius - 32 >= STAGE.hudHeight + 48;
    const py = preferAbove
      ? nt.y - nt.radius - 32
      : Math.min(STAGE.parapetY - pillH - 10, nt.y + nt.radius + 14);
    ctx.fillStyle = 'rgba(26, 17, 22, 0.92)';
    ctx.strokeStyle = COLORS.threatBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 4);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.parchment;
    ctx.fillText(tag, px + pillW * 0.5, py + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  function render(state, view, bestScore, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#141c26';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTime > 0 && view !== VIEW_TITLE) {
      shakeX = Math.sin(state.elapsed * 95) * state.shakeIntensity;
      shakeY = Math.cos(state.elapsed * 112) * state.shakeIntensity * 0.7;
    }

    ctx.setTransform(viewport.scale, 0, 0, viewport.scale, viewport.offsetX, viewport.offsetY);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, STAGE.width, STAGE.height);
    ctx.clip();

    // Shake ONLY the harbour playfield layer so top HUD and control bar stay razor-steady!
    ctx.save();
    ctx.translate(shakeX, shakeY);

    const isSurge = Boolean(state.stormSurge && state.stormSurge.active);
    const palette = isSurge
      ? STORM_SURGE_PALETTE
      : state.paletteOverride === 'storm_dusk'
        ? STORM_DUSK_PALETTE
        : state.paletteOverride === 'twilight_squall'
          ? TWILIGHT_SQUALL_PALETTE
          : (ACT_PALETTES[state.waveSpec.act] || ACT_PALETTES[0]);
    const isDark = Boolean(palette.isNight);
    drawHarbourBackdrop(ctx, state, palette);

    // Storm Surge rain sheets + lightning bolts paint across sky behind combat silhouettes!
    if (isSurge) {
      drawStormSurgeAtmosphere(ctx, state);
    }

    // Wind-Lull subtle violet vignette when time-slow crest is active.
    if (state.kite.windLullTimer > 0) {
      ctx.fillStyle = 'rgba(116, 70, 186, 0.14)';
      ctx.fillRect(0, STAGE.hudHeight, STAGE.width, STAGE.parapetY - STAGE.hudHeight);
    }

    // Tether strings & brass parapet reels sit cleanly under kite and rooks.
    drawGlassStrings(ctx, state, isDark);

    const livePlay = view === VIEW_PLAY;
    const showWorldTags = livePlay && !state.cleanShowcase;
    for (let i = 0; i < state.ribbons.length; i += 1) drawGoldRibbon(ctx, state.ribbons[i], isDark);
    for (let i = 0; i < state.crests.length; i += 1) drawWindCrest(ctx, state.crests[i], state.elapsed);
    if (state.boss) drawAlbatrossBoss(ctx, state.boss, state.elapsed, showWorldTags, isDark);
    for (let i = 0; i < state.enemies.length; i += 1) drawRook(ctx, state.enemies[i], state.elapsed, showWorldTags, isDark);
    for (let i = 0; i < state.projectiles.length; i += 1) drawProjectile(ctx, state.projectiles[i], isDark);

    drawPlayerKite(ctx, state.kite, state.elapsed, isDark);
    drawShearBursts(state);
    drawParticles(state);
    if (livePlay) drawNearestThreatSpotlight(state, showWorldTags);
    // Draw Wind-Crest labels AFTER bursts & strings so no label is ever occluded or clipped!
    if (livePlay) {
      for (let i = 0; i < state.crests.length; i += 1) drawWindCrestLabel(ctx, state.crests[i], state.elapsed);
    }
    drawCallouts(ctx, state);
    ctx.restore();

    drawTopHud(ctx, state, bestScore, view);
    if (view === VIEW_PLAY || (view !== VIEW_TITLE && view !== VIEW_OVER && view !== VIEW_PAUSED)) {
      drawHeroRuleStrip(ctx, state);
      drawShearBanner(ctx, state);
    }
    drawControlBar(ctx, state, muted);

    if (view === VIEW_TITLE) drawTitleOverlay(ctx, bestScore);
    else if (view === VIEW_PAUSED) drawPauseOverlay(ctx);
    else if (view === VIEW_OVER) drawGameOverOverlay(ctx, state, bestScore);

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    render,
    toStagePoint,
    resize,
  };
}
