// High-contrast maritime HUD, boss armour bar, active wind-crest badges, floating callouts,
// title launch card, pause sheet, and Game Over ledger with explicit CAUSE OF LOSS.
import { COLORS, KITE_TUNING, MONO_FONT, MULTIPLIER_DECAY_SECONDS, STAGE, UI_FONT } from './constants.js';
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

export function drawTopHud(ctx, state, bestScore) {
  // Deep maritime navy top bar with brass lower rule.
  ctx.fillStyle = COLORS.hudNavy;
  ctx.fillRect(0, 0, STAGE.width, STAGE.hudHeight);
  ctx.fillStyle = COLORS.hudBrass;
  ctx.fillRect(0, STAGE.hudHeight - 4, STAGE.width, 4);

  // LEFT: SCORE + BEST + LIVE GRAZE RISK MULTIPLIER PILL.
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = '#b9c8d8';
  ctx.fillText('SCORE', 20, 7);
  ctx.font = `900 32px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(formatScore(state.score), 20, 21);

  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = '#a4b8cc';
  ctx.fillText(`BEST ${formatScore(Math.max(bestScore, state.score))}`, 20, 55);

  // Risk Multiplier Pill (flames bright gold at x4/x6/x8!).
  const multX = 216;
  const multY = 10;
  const multW = 166;
  const multH = 52;
  const highRisk = state.multiplier >= 4;
  ctx.fillStyle = highRisk ? '#d98c1a' : '#2c3d50';
  ctx.strokeStyle = highRisk ? '#ffe380' : '#657a91';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(multX, multY, multW, multH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 24px ${UI_FONT}`;
  ctx.fillStyle = highRisk ? '#1a120a' : COLORS.gold;
  ctx.fillText(`x${state.multiplier}`, multX + 12, multY + 6);
  ctx.font = `800 13px ${UI_FONT}`;
  ctx.fillStyle = highRisk ? '#1a120a' : COLORS.parchment;
  ctx.fillText(`GRAZE · ${state.multiplierLabel}`, multX + 54, multY + 12);

  // Multiplier decay gauge bar inside the pill.
  const decayFrac = state.multiplier > 1 ? Math.max(0, state.multiplierTimer / MULTIPLIER_DECAY_SECONDS) : 0;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(multX + 12, multY + 37, multW - 24, 7);
  ctx.fillStyle = highRisk ? '#fff4b8' : COLORS.gold;
  ctx.fillRect(multX + 12, multY + 37, (multW - 24) * decayFrac, 7);

  // CENTER: GAME NAMEPLATE + WAVE NUMBER + WAVE QUOTA BAR.
  const centerX = STAGE.width * 0.5;
  ctx.textAlign = 'center';
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = COLORS.hudBrass;
  ctx.fillText(`GLASS-STRING  ·  SALTPORT HARBOUR`, centerX, 8);

  const waveCap = state.wave <= TOTAL_CAMPAIGN_WAVES ? `${state.wave} / ${TOTAL_CAMPAIGN_WAVES}` : `${state.wave}`;
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(`WAVE ${waveCap}  —  ${state.waveSpec.title}`, centerX, 24);

  // Wave completion bar.
  const barW = 310;
  const barX = centerX - barW * 0.5;
  const barY = 53;
  const quotaFrac = Math.min(1, state.waveCleared / Math.max(1, state.waveSpec.quota));
  ctx.fillStyle = '#111821';
  ctx.fillRect(barX, barY, barW, 11);
  ctx.fillStyle = state.boss ? COLORS.threatBright : COLORS.playerWing;
  ctx.fillRect(barX, barY, barW * (state.boss ? 1 : quotaFrac), 11);
  ctx.strokeStyle = COLORS.hudBrass;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(barX, barY, barW, 11);

  // RIGHT: LINE TENSION GAUGE + FEATS + LIVES (KITES IN TOP-RIGHT CORNER!).
  const tensionX = 874;
  ctx.textAlign = 'left';
  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = '#b9c8d8';
  const snapReady = state.kite.tension >= KITE_TUNING.minSnapTension;
  ctx.fillText(snapReady ? 'LINE TENSION · SNAP READY' : 'LINE TENSION · RECHARGING', tensionX, 10);

  ctx.fillStyle = '#111821';
  ctx.fillRect(tensionX, 28, 174, 14);
  ctx.fillStyle = snapReady ? COLORS.stringSnap : '#8c5c40';
  ctx.fillRect(tensionX, 28, 174 * (state.kite.tension / KITE_TUNING.maxTension), 14);
  ctx.strokeStyle = '#9db1c4';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(tensionX, 28, 174, 14);

  ctx.font = `800 12px ${MONO_FONT}`;
  ctx.fillStyle = '#e7d7ad';
  ctx.fillText(`FEATS ${state.featsUnlocked}/${state.featsTotal}  ·  SHEARED ${state.rooksSheared}`, tensionX, 49);

  // Top-Right Corner LIVES (KITES) box — crisp and unmistakable!
  const livesBoxX = 1070;
  ctx.fillStyle = '#263647';
  ctx.strokeStyle = COLORS.hudBrass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(livesBoxX, 10, 190, 52, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText('KITES', livesBoxX + 12, 16);
  ctx.font = `800 13px ${MONO_FONT}`;
  ctx.fillStyle = state.lives <= 1 ? COLORS.threatBright : COLORS.gold;
  ctx.fillText(`${state.lives}/${KITE_TUNING.maxLives}`, livesBoxX + 12, 36);

  for (let i = 0; i < KITE_TUNING.maxLives; i += 1) {
    drawMiniKiteIcon(ctx, livesBoxX + 86 + i * 38, 36, i < state.lives);
  }

  // Boss HP Bar directly below HUD when an Iron Albatross Boss is active!
  if (state.boss) {
    const b = state.boss;
    const bw = 540;
    const bx = (STAGE.width - bw) * 0.5;
    const by = STAGE.hudHeight + 10;
    ctx.fillStyle = 'rgba(24, 19, 24, 0.9)';
    ctx.strokeStyle = COLORS.threatBright;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 34, 7);
    ctx.fill();
    ctx.stroke();

    const pct = Math.max(0, b.hp / b.maxHp);
    ctx.fillStyle = COLORS.threatRed;
    ctx.fillRect(bx + 8, by + 18, (bw - 16) * pct, 10);
    ctx.strokeStyle = '#ffbfa8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx + 8, by + 18, bw - 16, 10);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `900 12px ${UI_FONT}`;
    ctx.fillStyle = COLORS.parchment;
    ctx.fillText(`${b.name}  ·  ${b.title}`, bx + 10, by + 3);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`${Math.ceil(pct * 100)}%`, bx + bw - 10, by + 3);
  }

  // Active Wind-Crest Buff Pills under top-left corner.
  const buffs = [];
  if (state.kite.galeEdgeTimer > 0) buffs.push({ label: `GALE-EDGE ${state.kite.galeEdgeTimer.toFixed(1)}s`, color: COLORS.emerald });
  if (state.kite.stormAnchorTimer > 0) buffs.push({ label: `STORM-ANCHOR ${state.kite.stormAnchorTimer.toFixed(1)}s`, color: COLORS.gold });
  if (state.kite.shieldActive) buffs.push({ label: 'SILK-SHIELD ACTIVE', color: COLORS.azure });
  if (state.kite.windLullTimer > 0) buffs.push({ label: `WIND-LULL ${state.kite.windLullTimer.toFixed(1)}s`, color: COLORS.violet });

  let bx = 18;
  const by = STAGE.hudHeight + 10;
  for (let i = 0; i < buffs.length; i += 1) {
    const bf = buffs[i];
    ctx.font = `900 13px ${UI_FONT}`;
    const w = ctx.measureText(bf.label).width + 22;
    ctx.fillStyle = bf.color;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = bf.color === COLORS.gold ? COLORS.ink : COLORS.white;
    ctx.fillText(bf.label, bx + 11, by + 13);
    bx += w + 10;
  }

  // Live Feat Unlocked Ribbon (top-right below HUD).
  if (state.featToast) {
    const ft = state.featToast;
    const tw = 280;
    const tx = STAGE.width - tw - 18;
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
    ctx.fillText(`FEAT: ${ft.title}  +${ft.bonus}`, tx + 20, ty + 6);
    ctx.font = `700 12px ${UI_FONT}`;
    ctx.fillStyle = '#4a3d33';
    ctx.fillText(ft.desc, tx + 20, ty + 23);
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
  ctx.fillStyle = COLORS.hudBrass;
  ctx.fillRect(0, y, STAGE.width, 2);

  const items = [
    { key: 'WASD / ARROWS / MOUSE', action: 'FLY KITE' },
    { key: 'SPACE / CLICK', action: 'SNAP-SHEAR LINE' },
    { key: 'R', action: 'INSTANT RESTART' },
    { key: 'P', action: 'PAUSE' },
    { key: 'M', action: muted ? 'AUDIO OFF' : 'AUDIO ON' },
  ];

  let x = 20;
  const cy = y + STAGE.controlBarHeight * 0.5 + 1;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    ctx.font = `900 12px ${MONO_FONT}`;
    const kw = ctx.measureText(it.key).width + 14;
    ctx.fillStyle = COLORS.parchment;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, cy - 11, kw, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(it.key, x + 7, cy);
    x += kw + 7;

    ctx.font = `800 12px ${UI_FONT}`;
    ctx.fillStyle = '#d3dfeb';
    ctx.fillText(it.action, x, cy);
    x += ctx.measureText(it.action).width + 20;
  }

  // Right-aligned live harbour wind telemetry (crisp ASCII direction so glyph size never shrinks).
  const wind = state.waveSpec.wind;
  const windStr = wind === 0 ? 'WIND CALM' : `CROSSWIND ${wind > 0 ? 'EAST >>' : '<< WEST'} ${Math.abs(wind)} KT`;
  ctx.textAlign = 'right';
  ctx.font = `900 12px ${MONO_FONT}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(windStr, STAGE.width - 20, cy);
}

export function drawCallouts(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < state.callouts.length; i += 1) {
    const co = state.callouts[i];
    const alpha = Math.min(1, co.ttl / Math.min(0.3, co.maxTtl));
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${co.size}px ${UI_FONT}`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeText(co.text, co.x, co.y);
    ctx.fillStyle = co.color;
    ctx.fillText(co.text, co.x, co.y);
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
