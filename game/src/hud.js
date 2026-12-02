// High-contrast maritime HUD, boss armour bar, active wind-crest badges, floating callouts,
// title launch card, pause sheet, and Game Over ledger with explicit CAUSE OF LOSS.
import { COLORS, KITE_TUNING, MONO_FONT, MULTIPLIER_DECAY_SECONDS, STAGE, UI_FONT } from './constants.js';
import { STORM_SURGE_MULTIPLIER } from './storm-surge.js';
import { TOTAL_CAMPAIGN_WAVES } from './waves.js';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_PAUSED = 'paused';
export const VIEW_OVER = 'over';

function formatScore(value) {
  return Math.max(0, Math.floor(value)).toLocaleString('en-US');
}

function drawMiniKiteIcon(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(10, -1);
  ctx.lineTo(0, 11);
  ctx.lineTo(-10, -1);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = COLORS.playerWing;
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = COLORS.playerCore;
    ctx.beginPath();
    ctx.arc(0, -1, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(250, 242, 223, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawTopHud(ctx, state, bestScore, view = VIEW_PLAY) {
  // Deep maritime navy top bar with brass lower rule.
  ctx.fillStyle = COLORS.hudNavy;
  ctx.fillRect(0, 0, STAGE.width, STAGE.hudHeight);
  ctx.fillStyle = COLORS.hudBrass;
  ctx.fillRect(0, STAGE.hudHeight - 4, STAGE.width, 4);

  // LEFT: SCORE + BEST + LIVE GRAZE RISK MULTIPLIER PILL (doubles during Storm Surge!).
  const surging = Boolean(state.stormSurge && state.stormSurge.active);
  const effMult = state.multiplier * (surging ? STORM_SURGE_MULTIPLIER : 1);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = '#b9c8d8';
  ctx.fillText('SCORE', 18, 7);
  ctx.font = `900 33px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(formatScore(state.score), 18, 20, 186);

  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = '#a4b8cc';
  ctx.fillText(`BEST ${formatScore(Math.max(bestScore, state.score))}`, 18, 55, 186);

  // Risk Multiplier Pill (flames gold at x4+, electric cyan-gold during Storm Surge x2!).
  const multX = 212;
  const multY = 10;
  const multW = 186;
  const multH = 52;
  const highRisk = state.multiplier >= 4;
  ctx.fillStyle = surging ? '#0e3c59' : highRisk ? '#d98c1a' : '#2c3d50';
  ctx.strokeStyle = surging ? COLORS.surgeCyan : highRisk ? '#ffe380' : '#657a91';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(multX, multY, multW, multH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 24px ${UI_FONT}`;
  ctx.fillStyle = surging ? COLORS.surgeGold : highRisk ? '#1a120a' : COLORS.gold;
  ctx.fillText(`x${effMult}`, multX + 10, multY + 6, 54);
  ctx.font = `900 12px ${UI_FONT}`;
  ctx.fillStyle = surging ? COLORS.surgeCyan : highRisk ? '#1a120a' : COLORS.parchment;
  const multCaption = surging ? `SURGE x2 · GRAZE x${state.multiplier}` : `GRAZE · ${state.multiplierLabel}`;
  ctx.fillText(multCaption, multX + 64, multY + 12, multW - 72);

  // Multiplier decay gauge bar inside the pill.
  const decayFrac = surging
    ? Math.max(0.15, (state.stormSurge.charge || 100) / 100)
    : state.multiplier > 1
      ? Math.max(0, state.multiplierTimer / MULTIPLIER_DECAY_SECONDS)
      : 0;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fillRect(multX + 10, multY + 37, multW - 20, 7);
  ctx.fillStyle = surging ? COLORS.surgeCyan : highRisk ? '#fff4b8' : COLORS.gold;
  ctx.fillRect(multX + 10, multY + 37, (multW - 20) * decayFrac, 7);

  // CENTER: GAME NAMEPLATE + WAVE NUMBER + WAVE QUOTA BAR.
  const centerX = STAGE.width * 0.5;
  ctx.textAlign = 'center';
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = surging ? COLORS.surgeCyan : COLORS.hudBrass;
  ctx.fillText(
    surging ? 'STORM SURGE ACTIVE  ·  x2 SCORE & FAST REEL' : 'GLASS-STRING  ·  SALTPORT HARBOUR',
    centerX,
    8,
    420,
  );

  const waveCap = state.wave <= TOTAL_CAMPAIGN_WAVES ? `${state.wave} / ${TOTAL_CAMPAIGN_WAVES}` : `${state.wave}`;
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(`WAVE ${waveCap}  —  ${state.waveSpec.title}`, centerX, 24, 420);

  // Wave completion bar.
  const barW = 316;
  const barX = centerX - barW * 0.5;
  const barY = 53;
  const quotaFrac = Math.min(1, state.waveCleared / Math.max(1, state.waveSpec.quota));
  ctx.fillStyle = '#111821';
  ctx.fillRect(barX, barY, barW, 11);
  ctx.fillStyle = state.boss ? COLORS.threatBright : surging ? COLORS.surgeCyan : COLORS.playerWing;
  ctx.fillRect(barX, barY, barW * (state.boss ? 1 : quotaFrac), 11);
  ctx.strokeStyle = surging ? COLORS.surgeCyan : COLORS.hudBrass;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(barX, barY, barW, 11);

  // RIGHT: LINE TENSION GAUGE + FEATS + LIVES (KITES IN TOP-RIGHT CORNER!).
  const tensionX = 870;
  ctx.textAlign = 'left';
  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = surging ? COLORS.surgeCyan : '#b9c8d8';
  const snapReady = state.kite.tension >= KITE_TUNING.minSnapTension;
  ctx.fillText(snapReady ? 'LINE TENSION · SNAP READY' : 'LINE TENSION · RECHARGING', tensionX, 10, 186);

  ctx.fillStyle = '#111821';
  ctx.fillRect(tensionX, 28, 178, 14);
  ctx.fillStyle = surging ? COLORS.surgeCyan : snapReady ? COLORS.stringSnap : '#8c5c40';
  ctx.fillRect(tensionX, 28, 178 * (state.kite.tension / KITE_TUNING.maxTension), 14);
  ctx.strokeStyle = '#9db1c4';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(tensionX, 28, 178, 14);

  ctx.font = `800 12px ${MONO_FONT}`;
  ctx.fillStyle = '#e7d7ad';
  ctx.fillText(`FEATS ${state.featsUnlocked}/${state.featsTotal}  ·  SHEARED ${state.rooksSheared}`, tensionX, 49, 188);

  // Top-Right Corner LIVES (KITES) box — crisp and unmistakable!
  const livesBoxX = 1070;
  ctx.fillStyle = '#263647';
  ctx.strokeStyle = COLORS.hudBrass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(livesBoxX, 10, 192, 52, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText('KITES', livesBoxX + 12, 16);
  ctx.font = `800 13px ${MONO_FONT}`;
  ctx.fillStyle = state.lives <= 1 ? COLORS.threatBright : COLORS.gold;
  ctx.fillText(`${state.lives}/${KITE_TUNING.maxLives}`, livesBoxX + 12, 36);

  for (let i = 0; i < KITE_TUNING.maxLives; i += 1) {
    drawMiniKiteIcon(ctx, livesBoxX + 88 + i * 38, 36, i < state.lives);
  }

  if (view === VIEW_OVER) return;

  // Boss HP Bar directly below HUD when an Iron Albatross Boss is active!
  if (state.boss) {
    const b = state.boss;
    const bw = 620;
    const bx = (STAGE.width - bw) * 0.5;
    const by = STAGE.hudHeight + 10;
    ctx.fillStyle = 'rgba(14, 15, 24, 0.94)';
    ctx.strokeStyle = COLORS.threatBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 44, 8);
    ctx.fill();
    ctx.stroke();

    const pct = Math.max(0, b.hp / b.maxHp);
    const phaseTag = pct <= 0.55 ? 'PHASE 2/2 · ENRAGED' : 'PHASE 1/2';
    ctx.fillStyle = '#2a161a';
    ctx.fillRect(bx + 10, by + 24, bw - 20, 13);
    ctx.fillStyle = pct <= 0.55 ? '#ff5436' : COLORS.threatRed;
    ctx.fillRect(bx + 10, by + 24, (bw - 20) * pct, 13);
    // Mid-bar phase divider notch.
    ctx.fillStyle = COLORS.parchment;
    ctx.fillRect(bx + 10 + (bw - 20) * 0.55 - 1.5, by + 22, 3, 17);
    ctx.strokeStyle = '#ffbfa8';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(bx + 10, by + 24, bw - 20, 13);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `900 15px ${UI_FONT}`;
    ctx.fillStyle = COLORS.parchment;
    ctx.fillText(`${b.name}  ·  ${phaseTag}`, bx + 12, by + 4, bw - 90);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`${Math.ceil(pct * 100)}%`, bx + bw - 12, by + 4);
  } else if (surging && !state.hideBuffPills) {
    // Centered Storm Surge set-piece ribbon when no boss bar occupies top-center!
    const sw = 440;
    const sx = (STAGE.width - sw) * 0.5;
    const sy = STAGE.hudHeight + 10;
    ctx.fillStyle = 'rgba(11, 31, 48, 0.92)';
    ctx.strokeStyle = COLORS.surgeCyan;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, 28, 7);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 13px ${UI_FONT}`;
    ctx.fillStyle = COLORS.surgeGold;
    const surgeNote = state.stormSurge.waveForced
      ? 'STORM SURGE WAVE  ·  x2 ALL SCORE  ·  +45% TENSION'
      : `STORM SURGE OVERDRIVE ${state.stormSurge.timer.toFixed(1)}s  ·  x2 ALL SCORE`;
    ctx.fillText(surgeNote, STAGE.width * 0.5, sy + 14, sw - 20);
  }

  // Active Wind-Crest + Storm Surge Buff Pills under top-left corner (wrapped neatly < x=356).
  if (!state.hideBuffPills) {
    const buffs = [];
    if (surging) {
      const sLabel = state.stormSurge.waveForced
        ? 'STORM SURGE x2'
        : `STORM SURGE x2 · ${state.stormSurge.timer.toFixed(1)}s`;
      buffs.push({ label: sLabel, color: '#0f5c80', border: COLORS.surgeCyan, text: COLORS.surgeGold });
    }
    if (state.kite.galeEdgeTimer > 0) buffs.push({ label: `GALE-EDGE ${state.kite.galeEdgeTimer.toFixed(1)}s`, color: COLORS.emerald, border: COLORS.ink, text: COLORS.white });
    if (state.kite.stormAnchorTimer > 0) buffs.push({ label: `STORM-ANCHOR ${state.kite.stormAnchorTimer.toFixed(1)}s`, color: COLORS.gold, border: COLORS.ink, text: COLORS.ink });
    if (state.kite.shieldActive) buffs.push({ label: 'SILK-SHIELD ACTIVE', color: COLORS.azure, border: COLORS.ink, text: COLORS.white });
    if (state.kite.windLullTimer > 0) buffs.push({ label: `WIND-LULL ${state.kite.windLullTimer.toFixed(1)}s`, color: COLORS.violet, border: COLORS.ink, text: COLORS.white });

    let bx = 18;
    let by = STAGE.hudHeight + 10;
    const maxLeftX = state.boss ? 318 : 412;
    for (let i = 0; i < buffs.length; i += 1) {
      const bf = buffs[i];
      ctx.font = `900 12px ${UI_FONT}`;
      const w = Math.ceil(ctx.measureText(bf.label).width) + 20;
      if (bx > 18 && bx + w > maxLeftX) {
        bx = 18;
        by += 30;
      }
      ctx.fillStyle = bf.color;
      ctx.strokeStyle = bf.border;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = bf.text;
      ctx.fillText(bf.label, bx + 10, by + 12.5);
      bx += w + 8;
    }
  }

  // Live Feat Unlocked Ribbon (top-right below HUD, strictly clear of center boss bar!).
  if (state.featToast) {
    const ft = state.featToast;
    const tw = 294;
    const tx = STAGE.width - tw - 16;
    const ty = STAGE.hudHeight + 10;
    ctx.fillStyle = COLORS.parchment;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(tx + 3, ty + 3, 10, 38);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `900 13px ${UI_FONT}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(`FEAT: ${ft.title}  +${ft.bonus}`, tx + 20, ty + 6, tw - 28);
    ctx.font = `700 12px ${UI_FONT}`;
    ctx.fillStyle = '#4a3d33';
    ctx.fillText(ft.desc, tx + 20, ty + 23, tw - 28);
  }

  // Brief hit-reason banner when losing a non-final life.
  if (state.lastHitBanner && state.lives > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bw = 460;
    const x = (STAGE.width - bw) * 0.5;
    const y = STAGE.hudHeight + 52;
    ctx.fillStyle = 'rgba(224, 45, 32, 0.92)';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = `900 14px ${UI_FONT}`;
    ctx.fillStyle = COLORS.white;
    ctx.fillText(state.lastHitBanner.text, STAGE.width * 0.5, y + 15);
    ctx.restore();
  }
}

export function drawControlBar(ctx, state, muted) {
  const y = STAGE.height - STAGE.controlBarHeight;
  ctx.fillStyle = '#18212b';
  ctx.fillRect(0, y, STAGE.width, STAGE.controlBarHeight);
  ctx.fillStyle = state.stormSurge && state.stormSurge.active ? COLORS.surgeCyan : COLORS.hudBrass;
  ctx.fillRect(0, y, STAGE.width, 2);

  const items = [
    { key: 'WASD / MOUSE', action: 'FLY' },
    { key: 'SPACE / CLICK', action: 'SNAP-SHEAR' },
    { key: 'R', action: 'RESTART' },
    { key: 'P', action: 'PAUSE' },
    { key: 'M', action: muted ? 'AUDIO OFF' : 'AUDIO ON' },
  ];

  let x = 18;
  const cy = y + STAGE.controlBarHeight * 0.5 + 1;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    ctx.font = `900 11px ${MONO_FONT}`;
    const kw = Math.ceil(ctx.measureText(it.key).width) + 12;
    ctx.fillStyle = COLORS.parchment;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, cy - 10, kw, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(it.key, x + 6, cy);
    x += kw + 6;

    ctx.font = `800 11px ${UI_FONT}`;
    ctx.fillStyle = '#d3dfeb';
    ctx.fillText(it.action, x, cy);
    x += Math.ceil(ctx.measureText(it.action).width) + 16;
  }

  // Center-right 10-second risk-reward rule reminder (cleanly bounded between controls and wind readout).
  ctx.textAlign = 'left';
  ctx.font = `900 12px ${UI_FONT}`;
  ctx.fillStyle = '#ffe285';
  ctx.fillText('GRAZE CLOSE = x8  ·  SNAP STRING TO MULTI-SHEAR', Math.max(x + 12, 650), cy, 350);

  // Right-aligned live harbour wind / Storm Surge telemetry.
  const wind = state.waveSpec.wind;
  const surging = Boolean(state.stormSurge && state.stormSurge.active);
  const windStr = surging
    ? `SURGE x2 · ${wind > 0 ? 'EAST >>' : '<< WEST'} ${Math.abs(wind)} KT`
    : wind === 0
      ? 'WIND CALM'
      : `CROSSWIND ${wind > 0 ? 'EAST >>' : '<< WEST'} ${Math.abs(wind)} KT`;
  ctx.textAlign = 'right';
  ctx.font = `900 12px ${MONO_FONT}`;
  ctx.fillStyle = surging ? COLORS.surgeCyan : COLORS.gold;
  ctx.fillText(windStr, STAGE.width - 18, cy, 240);
}

export function drawHeroRuleStrip(ctx, state) {
  // Bold one-line 10-second rule hero banner right under the top HUD — readable at thumbnail scale!
  if (!state.showRuleBanner && !(state.wave === 1 && state.elapsed < 10)) return;
  if (state.boss) return;

  ctx.save();
  const partA = 'GRAZE CLOSE = x8';
  const partSep = '  —  ';
  const partB = 'SNAP THE STRING TO MULTI-SHEAR';
  ctx.font = `900 22px ${UI_FONT}`;
  const wA = ctx.measureText(partA).width;
  const wSep = ctx.measureText(partSep).width;
  const wB = ctx.measureText(partB).width;
  const totalTextW = wA + wSep + wB;

  const pillW = Math.ceil(totalTextW) + 52;
  const pillH = 40;
  const px = (STAGE.width - pillW) * 0.5;
  const py = STAGE.hudHeight + 10;

  ctx.fillStyle = 'rgba(10, 18, 34, 0.90)';
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, 9);
  ctx.fill();
  ctx.stroke();

  const textStartX = (STAGE.width - totalTextW) * 0.5;
  const cy = py + pillH * 0.5 + 1;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffe052';
  ctx.fillText(partA, textStartX, cy);
  ctx.fillStyle = '#9db7d4';
  ctx.fillText(partSep, textStartX + wA, cy);
  ctx.fillStyle = '#fffdf4';
  ctx.fillText(partB, textStartX + wA + wSep, cy);
  ctx.restore();
}

export function drawShearBanner(ctx, state) {
  const sb = state.shearBanner;
  if (!sb) return;
  const alpha = Math.min(1, sb.ttl / Math.min(0.32, sb.maxTtl));
  const hasHeroRule = Boolean(state.showRuleBanner || (state.wave === 1 && state.elapsed < 10)) && !state.boss;
  const cy = sb.y || (state.boss ? STAGE.hudHeight + 84 : hasHeroRule ? STAGE.hudHeight + 86 : STAGE.hudHeight + 56);
  const cx = sb.x || STAGE.width * 0.5;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Bold arcade headline!
  const headlineSize = sb.size || 38;
  ctx.font = `900 ${headlineSize}px ${UI_FONT}`;
  ctx.lineWidth = 8;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText(sb.headline, cx, cy, 780);
  ctx.fillStyle = sb.accent || COLORS.stringSnap;
  ctx.fillText(sb.headline, cx, cy, 780);

  // Optional explicit risk-reward score math pill directly underneath!
  if (sb.formula) {
    ctx.font = `900 14px ${MONO_FONT}`;
    const fw = Math.min(680, Math.ceil(ctx.measureText(sb.formula).width) + 28);
    const fh = 25;
    const fx = cx - fw * 0.5;
    const fy = cy + 23;
    ctx.fillStyle = 'rgba(14, 22, 36, 0.94)';
    ctx.strokeStyle = sb.accent || COLORS.hudBrass;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw, fh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.parchment;
    ctx.fillText(sb.formula, cx, fy + fh * 0.5 + 0.5, fw - 18);
  }
  ctx.restore();
}

export function drawCallouts(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const minY = state.shearBanner ? STAGE.hudHeight + 122 : STAGE.hudHeight + 48;
  for (let i = 0; i < state.callouts.length; i += 1) {
    const co = state.callouts[i];
    const alpha = Math.min(1, co.ttl / Math.min(0.3, co.maxTtl));
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${co.size}px ${UI_FONT}`;
    const halfW = Math.ceil(ctx.measureText(co.text).width * 0.5) + 12;
    const drawX = Math.max(halfW, Math.min(STAGE.width - halfW, co.x));
    const drawY = Math.max(minY, Math.min(STAGE.parapetY - 26, co.y));
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeText(co.text, drawX, drawY);
    ctx.fillStyle = co.color;
    ctx.fillText(co.text, drawX, drawY);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawTitleOverlay(ctx, bestScore) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 36, 0.48)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  const w = 780;
  const h = 468;
  const x = (STAGE.width - w) * 0.5;
  const y = (STAGE.height - h) * 0.5 - 8;

  ctx.fillStyle = COLORS.parchment;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();

  // Header ribbon.
  ctx.fillStyle = COLORS.hudNavy;
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, w - 16, 118, 10);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `900 15px ${MONO_FONT}`;
  ctx.fillStyle = COLORS.hudBrass;
  ctx.fillText('SALTPORT HARBOUR WAR-KITE ARCADE', STAGE.width * 0.5, y + 20);

  ctx.font = `900 54px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText('GLASS-STRING', STAGE.width * 0.5, y + 40);

  ctx.font = `800 15px ${UI_FONT}`;
  ctx.fillStyle = '#e7d5a8';
  ctx.fillText('12 ESCALATING WAVES  ·  6 ROOK TYPES  ·  4 WIND-CRESTS  ·  10 FEATS', STAGE.width * 0.5, y + 100);

  // Three crisp illustrated rule cards.
  const steps = [
    { num: '1. DRAPE', text: 'Fly your kite so clockwork rooks cross your glass string.' },
    { num: '2. GRAZE x8', text: 'Skim close to threats to stack x8 score & refill tension.' },
    { num: '3. SNAP-SHEAR', text: 'Press SPACE or CLICK to turn the line razor-gold & slice all!' },
  ];
  const cardW = 228;
  const cardY = y + 148;
  for (let i = 0; i < steps.length; i += 1) {
    const cx = x + 28 + i * (cardW + 20);
    ctx.fillStyle = COLORS.parchmentDark;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx, cardY, cardW, 132, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 20px ${UI_FONT}`;
    ctx.fillStyle = i === 1 ? '#b85c00' : COLORS.hudNavy;
    ctx.fillText(steps[i].num, cx + cardW * 0.5, cardY + 16);

    ctx.font = `700 15px ${UI_FONT}`;
    ctx.fillStyle = '#2d2420';
    const words = steps[i].text.split(' ');
    let line = '';
    let ly = cardY + 52;
    for (let wIdx = 0; wIdx < words.length; wIdx += 1) {
      const test = line ? `${line} ${words[wIdx]}` : words[wIdx];
      if (ctx.measureText(test).width > cardW - 24) {
        ctx.fillText(line, cx + cardW * 0.5, ly);
        line = words[wIdx];
        ly += 22;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx + cardW * 0.5, ly);
  }

  // Controls + Best line.
  ctx.font = `800 16px ${UI_FONT}`;
  ctx.fillStyle = '#362c28';
  ctx.fillText('MOVE: WASD / ARROWS / MOUSE    ·    SNAP-SHEAR: SPACE / LEFT-CLICK    ·    INSTANT RESTART: R', STAGE.width * 0.5, y + 306);

  if (bestScore > 0) {
    ctx.font = `900 16px ${MONO_FONT}`;
    ctx.fillStyle = '#8c4e14';
    ctx.fillText(`HARBOUR RECORD: ${formatScore(bestScore)}`, STAGE.width * 0.5, y + 334);
  }

  // Launch CTA button.
  const btnW = 360;
  const btnH = 58;
  const btnX = (STAGE.width - btnW) * 0.5;
  const btnY = y + h - 82;
  ctx.fillStyle = COLORS.gold;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = `900 24px ${UI_FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('LAUNCH KITE  [SPACE / CLICK]', STAGE.width * 0.5, btnY + btnH * 0.5);
  ctx.restore();
}

export function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 25, 35, 0.56)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  const w = 480;
  const h = 220;
  const x = (STAGE.width - w) * 0.5;
  const y = (STAGE.height - h) * 0.5;

  ctx.fillStyle = COLORS.parchment;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `900 42px ${UI_FONT}`;
  ctx.fillStyle = COLORS.hudNavy;
  ctx.fillText('PAUSED', STAGE.width * 0.5, y + 32);

  ctx.font = `700 18px ${UI_FONT}`;
  ctx.fillStyle = '#3c312b';
  ctx.fillText('The gale holds still over Saltport.', STAGE.width * 0.5, y + 96);
  ctx.font = `900 18px ${UI_FONT}`;
  ctx.fillStyle = '#b35c00';
  ctx.fillText('[P] / CLICK TO RESUME   ·   [R] INSTANT RESTART', STAGE.width * 0.5, y + 148);
  ctx.restore();
}

export function drawGameOverOverlay(ctx, state, bestScore) {
  ctx.save();

  // First highlight the EXACT fatal collision spot on the frozen playfield behind the card!
  if (state.deathCause) {
    const dc = state.deathCause;
    ctx.strokeStyle = COLORS.threatBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dc.x, dc.y, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(dc.attackerX, dc.attackerY);
    ctx.lineTo(dc.x, dc.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Bold X at exact point of loss.
    ctx.beginPath();
    ctx.moveTo(dc.x - 16, dc.y - 16);
    ctx.lineTo(dc.x + 16, dc.y + 16);
    ctx.moveTo(dc.x + 16, dc.y - 16);
    ctx.lineTo(dc.x - 16, dc.y + 16);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(16, 22, 31, 0.62)';
  ctx.fillRect(0, STAGE.hudHeight, STAGE.width, STAGE.height - STAGE.hudHeight - STAGE.controlBarHeight);

  const w = 740;
  const h = 456;
  const x = (STAGE.width - w) * 0.5;
  const y = STAGE.hudHeight + (STAGE.height - STAGE.hudHeight - STAGE.controlBarHeight - h) * 0.5;

  // Parchment ledger panel with thick ink border.
  ctx.fillStyle = COLORS.parchment;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();

  // Crimson GAME OVER banner header.
  ctx.fillStyle = COLORS.threatRed;
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, w - 16, 76, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 46px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText('GAME OVER', STAGE.width * 0.5, y + 48);

  // Huge unmistakable FINAL SCORE banner (readable even at 256px thumbnail!).
  const scoreBoxY = y + 98;
  ctx.fillStyle = COLORS.hudNavy;
  ctx.strokeStyle = COLORS.hudBrass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 26, scoreBoxY, w - 52, 94, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = 'top';
  ctx.font = `900 15px ${UI_FONT}`;
  ctx.fillStyle = '#c4d4e3';
  const recordTag = state.score >= bestScore && state.score > 0 ? 'FINAL SCORE  ·  NEW HARBOUR RECORD!' : `FINAL SCORE  ·  BEST ${formatScore(bestScore)}`;
  ctx.fillText(recordTag, STAGE.width * 0.5, scoreBoxY + 10);

  ctx.font = `900 54px ${UI_FONT}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(formatScore(state.score), STAGE.width * 0.5, scoreBoxY + 30);

  // Four concise telemetry tiles.
  const stats = [
    { label: 'WAVE REACHED', value: `${state.wave} / ${TOTAL_CAMPAIGN_WAVES}` },
    { label: 'MAX GRAZE', value: `x${state.maxMultiplier}` },
    { label: 'ROOKS SHEARED', value: String(state.rooksSheared) },
    { label: 'FEATS', value: `${state.featsUnlocked} / ${state.featsTotal}` },
  ];
  const tileW = 158;
  const tileY = scoreBoxY + 110;
  for (let i = 0; i < stats.length; i += 1) {
    const tx = x + 26 + i * (tileW + 18.6);
    ctx.fillStyle = COLORS.parchmentDark;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(tx, tileY, tileW, 70, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillStyle = '#57483f';
    ctx.fillText(stats[i].label, tx + tileW * 0.5, tileY + 10);
    ctx.font = `900 26px ${UI_FONT}`;
    ctx.fillStyle = COLORS.hudNavy;
    ctx.fillText(stats[i].value, tx + tileW * 0.5, tileY + 32);
  }

  // Explicit CAUSE OF LOSS box — strictly width-bounded so zero overflow for any attacker name!
  const causeY = tileY + 84;
  ctx.fillStyle = '#fde6de';
  ctx.strokeStyle = COLORS.threatRed;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(x + 26, causeY, w - 52, 64, 8);
  ctx.fill();
  ctx.stroke();

  const cause = state.deathCause;
  const causeHeader = cause
    ? `CAUSE OF LOSS  ·  WAVE ${cause.wave} (${cause.waveTitle})`
    : 'CAUSE OF LOSS  ·  ALL KITES LOST';
  const causeDetail = cause
    ? `Struck by ${cause.attacker}`
    : 'Fly again to defend Saltport Harbour.';

  const maxCauseWidth = w - 84;
  ctx.font = `900 14px ${UI_FONT}`;
  ctx.fillStyle = '#a81c14';
  ctx.fillText(causeHeader, STAGE.width * 0.5, causeY + 11, maxCauseWidth);
  ctx.font = `800 18px ${UI_FONT}`;
  ctx.fillStyle = '#2b1b18';
  ctx.fillText(causeDetail, STAGE.width * 0.5, causeY + 34, maxCauseWidth);

  // Instant Restart CTA button.
  const btnW = 460;
  const btnH = 54;
  const btnX = (STAGE.width - btnW) * 0.5;
  const btnY = y + h - 72;
  ctx.fillStyle = COLORS.gold;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('[R] / SPACE / CLICK  —  INSTANT RESTART', STAGE.width * 0.5, btnY + btnH * 0.5);

  ctx.restore();
}
