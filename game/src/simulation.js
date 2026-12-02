// Pure headless 60 Hz arcade simulation: kite flight, parapet reel geometry, Close-Graze x8 ladder,
// Snap-Shear line slicing, 6 rook archetypes, Iron Albatross boss phases, power-ups, and death ledger.
import {
  COLORS,
  DART_CUT_POINTS,
  GRAZE_BASE_POINTS,
  GRAZE_LADDER,
  KITE_TUNING,
  MULTIPLIER_DECAY_SECONDS,
  RIBBON_BASE_POINTS,
  STAGE,
} from './constants.js';
import { createFeatTracker, FEAT_CATALOG } from './feats.js';
import {
  activateStormSurge,
  addStormSurgeCharge,
  createStormSurgeState,
  spawnSurgeBolt,
  STORM_SURGE_DURATION,
  STORM_SURGE_MULTIPLIER,
  STORM_SURGE_TENSION_BOOST,
  updateStormSurge,
} from './storm-surge.js';
import { ALBATROSS_CONFIG, CREST_CATALOG, CREST_ORDER, getWaveSpec, ROOK_ARCHETYPES } from './waves.js';

export const EVENT_SNAP = 1;
export const EVENT_GRAZE = 2;
export const EVENT_SHEAR = 4;
export const EVENT_MULTI_SHEAR = 8;
export const EVENT_CREST = 16;
export const EVENT_HIT = 32;
export const EVENT_WAVE = 64;
export const EVENT_BOSS = 128;
export const EVENT_OVER = 256;
export const EVENT_SURGE = 512;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distanceToSegmentSq(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    const dx = px - ax;
    const dy = py - ay;
    return { distSq: dx * dx + dy * dy, t: 0, cx: ax, cy: ay };
  }
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return { distSq: dx * dx + dy * dy, t, cx, cy };
}

function tierForPips(pips) {
  let chosen = GRAZE_LADDER[0];
  for (let i = 0; i < GRAZE_LADDER.length; i += 1) {
    if (pips >= GRAZE_LADDER[i].minPips) chosen = GRAZE_LADDER[i];
  }
  return chosen;
}

export function createSimulation(rng) {
  const feats = createFeatTracker();

  const state = {
    elapsed: 0,
    wave: 1,
    waveSpec: getWaveSpec(1),
    waveCleared: 0,
    waveSpawned: 0,
    waveBannerTimer: 0,
    score: 0,
    lives: KITE_TUNING.maxLives,
    grazePips: 0,
    multiplier: 1,
    multiplierLabel: 'CALM',
    multiplierTimer: 0,
    maxMultiplier: 1,
    rooksSheared: 0,
    totalGrazes: 0,
    noHitGrazes: 0,
    bestSingleShear: 0,
    dartsCut: 0,
    twinMultiShears: 0,
    bossesDefeated: 0,
    featsUnlocked: 0,
    featsTotal: FEAT_CATALOG.length,
    featToast: null,
    hitStop: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    spawnTimer: 0.7,
    crestDropCounter: 0,
    deathCause: null,
    lastHitBanner: null,
    shearBanner: null,
    paletteOverride: null,
    showRuleBanner: false,
    cleanShowcase: false,
    hideBuffPills: false,
    stormSurge: createStormSurgeState(),
    kite: {
      x: STAGE.width * 0.5,
      y: STAGE.height * 0.48,
      vx: 0,
      vy: 0,
      tilt: 0,
      invuln: 0,
      tension: KITE_TUNING.maxTension,
      snapTimer: 0,
      snapCooldown: 0,
      shieldActive: false,
      galeEdgeTimer: 0,
      stormAnchorTimer: 0,
      windLullTimer: 0,
      grazeFlash: 0,
      tailPoints: [],
    },
    reel: {
      x: STAGE.width * 0.5,
      vx: 0,
      spin: 0,
    },
    strings: [],
    enemies: [],
    projectiles: [],
    ribbons: [],
    crests: [],
    particles: [],
    callouts: [],
    shearBursts: [],
    boss: null,
    nearestThreat: null,
    nextEntityId: 1,
  };

  function initTail() {
    state.kite.tailPoints.length = 0;
    for (let i = 0; i < 8; i += 1) {
      state.kite.tailPoints.push({ x: state.kite.x, y: state.kite.y + i * 9 });
    }
  }

  function rebuildStrings() {
    const k = state.kite;
    const r = state.reel;
    state.strings.length = 0;
    if (k.stormAnchorTimer > 0) {
      const leftX = clamp(r.x - KITE_TUNING.twinReelHalfSpan, 92, STAGE.width - 260);
      const rightX = clamp(r.x + KITE_TUNING.twinReelHalfSpan, 260, STAGE.width - 92);
      state.strings.push({ ax: leftX, ay: STAGE.parapetY, bx: k.x, by: k.y });
      state.strings.push({ ax: rightX, ay: STAGE.parapetY, bx: k.x, by: k.y });
    } else {
      state.strings.push({ ax: r.x, ay: STAGE.parapetY, bx: k.x, by: k.y });
    }
  }

  function effectiveScoreMult() {
    return state.multiplier * (state.stormSurge.active ? STORM_SURGE_MULTIPLIER : 1);
  }

  function configureWave(waveNumber) {
    state.wave = waveNumber;
    state.waveSpec = getWaveSpec(waveNumber);
    state.waveCleared = 0;
    state.waveSpawned = 0;
    state.waveBannerTimer = 2.1;
    state.spawnTimer = 0.42;
    state.boss = null;
    if (state.waveSpec.isStormSurge) {
      activateStormSurge(state, 18, true, rng);
    } else if (state.stormSurge.waveForced) {
      state.stormSurge = createStormSurgeState();
    }
  }

  function reset() {
    feats.reset();
    state.elapsed = 0;
    state.score = 0;
    state.lives = KITE_TUNING.maxLives;
    state.grazePips = 0;
    state.multiplier = 1;
    state.multiplierLabel = 'CALM';
    state.multiplierTimer = 0;
    state.maxMultiplier = 1;
    state.rooksSheared = 0;
    state.totalGrazes = 0;
    state.noHitGrazes = 0;
    state.bestSingleShear = 0;
    state.dartsCut = 0;
    state.twinMultiShears = 0;
    state.bossesDefeated = 0;
    state.featsUnlocked = 0;
    state.featToast = null;
    state.hitStop = 0;
    state.shakeTime = 0;
    state.shakeIntensity = 0;
    state.crestDropCounter = 0;
    state.deathCause = null;
    state.lastHitBanner = null;
    state.shearBanner = null;
    state.paletteOverride = null;
    state.showRuleBanner = false;
    state.cleanShowcase = false;
    state.hideBuffPills = false;
    state.stormSurge = createStormSurgeState();
    state.enemies.length = 0;
    state.projectiles.length = 0;
    state.ribbons.length = 0;
    state.crests.length = 0;
    state.particles.length = 0;
    state.callouts.length = 0;
    state.shearBursts.length = 0;
    state.boss = null;
    state.nearestThreat = null;
    state.nextEntityId = 1;

    state.kite.x = STAGE.width * 0.5;
    state.kite.y = STAGE.height * 0.5;
    state.kite.vx = 0;
    state.kite.vy = 0;
    state.kite.tilt = 0;
    state.kite.invuln = 0;
    state.kite.tension = KITE_TUNING.maxTension;
    state.kite.snapTimer = 0;
    state.kite.snapCooldown = 0;
    state.kite.shieldActive = false;
    state.kite.galeEdgeTimer = 0;
    state.kite.stormAnchorTimer = 0;
    state.kite.windLullTimer = 0;
    state.kite.grazeFlash = 0;
    state.reel.x = STAGE.width * 0.5;
    state.reel.vx = 0;
    state.reel.spin = 0;

    initTail();
    configureWave(1);
    rebuildStrings();
  }

  function addCallout(text, x, y, color, size = 22, ttl = 0.95) {
    const minY = state.shearBanner ? STAGE.hudHeight + 124 : STAGE.hudHeight + 52;
    let cx = clamp(x, 150, STAGE.width - 150);
    let cy = clamp(y, minY, STAGE.parapetY - 30);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      let overlaps = false;
      for (let i = 0; i < state.callouts.length; i += 1) {
        const other = state.callouts[i];
        if (Math.abs(other.x - cx) < 190 && Math.abs(other.y - cy) < 34) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) break;
      cy = clamp(cy + 36, minY, STAGE.parapetY - 30);
    }
    state.callouts.push({
      text,
      x: cx,
      y: cy,
      vy: -42,
      color,
      size,
      ttl,
      maxTtl: ttl,
    });
  }

  function emitParticles(x, y, color, count, speedMin = 70, speedMax = 240, shape = 'shard') {
    for (let i = 0; i < count; i += 1) {
      const angle = rng.range(0, Math.PI * 2);
      const speed = rng.range(speedMin, speedMax);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: rng.range(3.5, 8.5),
        rotation: rng.range(0, Math.PI * 2),
        vRot: rng.range(-9, 9),
        color,
        shape,
        ttl: rng.range(0.28, 0.62),
        maxTtl: 0.62,
      });
    }
  }

  function spawnRibbon(x, y, value = RIBBON_BASE_POINTS) {
    state.ribbons.push({
      x,
      y,
      vx: rng.range(-65, 65),
      vy: rng.range(-120, -40),
      value,
      phase: rng.range(0, Math.PI * 2),
      ttl: 8.0,
    });
  }

  function spawnCrest(x, y, forcedKind = null) {
    const id = forcedKind || CREST_ORDER[state.crestDropCounter % CREST_ORDER.length];
    state.crestDropCounter += 1;
    const spec = CREST_CATALOG[id];
    state.crests.push({
      id: spec.id,
      name: spec.name,
      shortText: spec.shortText,
      color: spec.color,
      x: clamp(x, 128, STAGE.width - 128),
      y: clamp(y, STAGE.playMinY + 46, STAGE.playMaxY - 96),
      vy: 38,
      phase: rng.range(0, Math.PI * 2),
      ttl: 11.0,
    });
  }

  function spawnProjectile(x, y, vx, vy, kind, sourceName) {
    state.projectiles.push({
      id: state.nextEntityId++,
      x,
      y,
      vx,
      vy,
      radius: kind === 'ember' ? 10 : 9,
      kind,
      sourceName,
      grazed: false,
      age: 0,
      ttl: 6.5,
    });
  }

  function spawnRook(archetypeId, customPos = null) {
    const spec = ROOK_ARCHETYPES[archetypeId];
    const fromLeft = rng.chance(0.5);
    let x = customPos ? customPos.x : fromLeft ? -36 : STAGE.width + 36;
    let y = customPos ? customPos.y : rng.range(STAGE.playMinY + 28, STAGE.playMaxY - 190);
    let vx = (fromLeft ? 1 : -1) * spec.speed;
    let vy = 0;

    if (archetypeId === 'talon_diver') {
      x = customPos ? customPos.x : rng.range(130, STAGE.width - 130);
      y = customPos ? customPos.y : STAGE.hudHeight - 10;
      vx = 0;
      vy = 110;
    } else if (archetypeId === 'cinder_gull') {
      y = customPos ? customPos.y : rng.range(STAGE.playMinY + 20, STAGE.playMinY + 130);
    } else if (archetypeId === 'lantern_bomber') {
      x = customPos ? customPos.x : rng.range(160, STAGE.width - 160);
      y = customPos ? customPos.y : STAGE.hudHeight - 16;
      vx = rng.range(-36, 36);
      vy = spec.speed;
    } else if (archetypeId === 'storm_harrier') {
      y = customPos ? customPos.y : rng.range(STAGE.playMinY + 70, STAGE.playMaxY - 110);
      vx = (fromLeft ? 1 : -1) * spec.speed;
    }

    state.enemies.push({
      id: state.nextEntityId++,
      type: spec.id,
      name: spec.name,
      deathVerb: spec.deathVerb,
      x,
      y,
      vx,
      vy,
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      score: spec.score,
      phase: rng.range(0, Math.PI * 2),
      aiState: 'enter',
      aiTimer: 0,
      fireTimer: rng.range(0.7, 1.5),
      telegraph: null,
      grazedCooldown: 0,
      onString: false,
      stringHitX: 0,
      stringHitY: 0,
      hurtFlash: 0,
      facing: vx >= 0 ? 1 : -1,
    });
  }

  function spawnBoss(bossKey) {
    const cfg = ALBATROSS_CONFIG[bossKey];
    state.boss = {
      key: bossKey,
      name: cfg.name,
      title: cfg.title,
      x: STAGE.width * 0.5,
      y: STAGE.playMinY + 115,
      vx: 115,
      vy: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      score: cfg.score,
      wingspan: cfg.wingspan,
      radius: 46,
      aiState: 'patrol',
      aiTimer: 1.6,
      volleyCount: cfg.volleyCount,
      volleyCooldown: cfg.volleyCooldown,
      telegraphArc: null,
      swoopTargetY: 320,
      shearInvuln: 0,
      hurtFlash: 0,
      grazedCooldown: 0,
      onString: false,
      stringHitX: 0,
      stringHitY: 0,
      wingPhase: 0,
    };
    addCallout(`${cfg.name} APPROACHES!`, STAGE.width * 0.5, 190, COLORS.threatBright, 30, 1.8);
  }

  function triggerShake(intensity, duration) {
    state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
    state.shakeTime = Math.max(state.shakeTime, duration);
  }

  function refreshFeats() {
    const unlockedNow = feats.evaluate({
      rooksSheared: state.rooksSheared,
      bestSingleShear: state.bestSingleShear,
      maxMultiplier: state.maxMultiplier,
      noHitGrazes: state.noHitGrazes,
      dartsCut: state.dartsCut,
      twinMultiShears: state.twinMultiShears,
      bossesDefeated: state.bossesDefeated,
      score: state.score,
    });
    state.featsUnlocked = feats.count();
    for (let i = 0; i < unlockedNow.length; i += 1) {
      const f = unlockedNow[i];
      state.score += f.bonus;
      state.featToast = { title: f.title, desc: f.desc, bonus: f.bonus, ttl: 2.6, maxTtl: 2.6 };
    }
  }

  function awardGraze(x, y) {
    state.grazePips += 1;
    state.totalGrazes += 1;
    state.noHitGrazes += 1;
    const tier = tierForPips(state.grazePips);
    state.multiplier = tier.multiplier;
    state.multiplierLabel = tier.label;
    state.multiplierTimer = MULTIPLIER_DECAY_SECONDS;
    if (state.multiplier > state.maxMultiplier) state.maxMultiplier = state.multiplier;
    const mult = effectiveScoreMult();
    const pts = GRAZE_BASE_POINTS * mult;
    state.score += pts;
    state.kite.tension = Math.min(KITE_TUNING.maxTension, state.kite.tension + KITE_TUNING.grazeTensionBonus);
    state.kite.grazeFlash = 0.24;
    const surged = addStormSurgeCharge(state, 9, rng);
    emitParticles((x + state.kite.x) * 0.5, (y + state.kite.y) * 0.5, COLORS.gold, 8, 90, 210, 'spark');
    // Coalesce rapid graze callouts so stacked text never crowds the combo banner.
    for (let i = state.callouts.length - 1; i >= 0; i -= 1) {
      if (state.callouts[i].text.startsWith('GRAZE x')) state.callouts.splice(i, 1);
    }
    addCallout(`GRAZE x${mult} +${pts}`, state.kite.x, state.kite.y - 42, COLORS.gold, 20, 0.72);
    refreshFeats();
    return surged ? EVENT_SURGE : 0;
  }

  function applyDamageToKite(attackerName, detail, attackerX, attackerY) {
    if (state.kite.invuln > 0 || state.lives <= 0) return 0;
    if (state.kite.shieldActive) {
      state.kite.shieldActive = false;
      state.kite.invuln = 1.25;
      state.hitStop = 0.06;
      triggerShake(7, 0.22);
      emitParticles(state.kite.x, state.kite.y, COLORS.azure, 18, 120, 290, 'spark');
      addCallout('SILK WARD ABSORBED HIT!', state.kite.x, state.kite.y - 38, COLORS.azure, 22, 1.1);
      // Clear immediate danger projectiles around the kite.
      for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
        const p = state.projectiles[i];
        if (Math.hypot(p.x - state.kite.x, p.y - state.kite.y) < 160) {
          state.projectiles.splice(i, 1);
        }
      }
      return EVENT_HIT;
    }

    state.lives -= 1;
    state.kite.invuln = KITE_TUNING.invulnSeconds;
    state.grazePips = Math.max(0, Math.floor(state.grazePips * 0.35));
    const tier = tierForPips(state.grazePips);
    state.multiplier = tier.multiplier;
    state.multiplierLabel = tier.label;
    state.noHitGrazes = 0;
    state.hitStop = 0.095;
    triggerShake(13, 0.32);

    state.deathCause = {
      attacker: attackerName,
      detail,
      wave: state.wave,
      waveTitle: state.waveSpec.title,
      x: state.kite.x,
      y: state.kite.y,
      attackerX,
      attackerY,
    };
    state.lastHitBanner = {
      text: `STRUCK BY ${attackerName} · ${state.lives} ${state.lives === 1 ? 'KITE' : 'KITES'} LEFT`,
      ttl: 2.0,
    };

    emitParticles(state.kite.x, state.kite.y, COLORS.threatBright, 24, 100, 320, 'shard');
    emitParticles(state.kite.x, state.kite.y, COLORS.playerCore, 12, 80, 240, 'spark');
    addCallout(`HIT BY ${attackerName}!`, state.kite.x, state.kite.y - 40, COLORS.threatBright, 24, 1.15);

    if (state.lives <= 0) {
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function executeSnapShear() {
    const k = state.kite;
    if (k.snapCooldown > 0 || k.tension < KITE_TUNING.minSnapTension) return 0;

    let events = EVENT_SNAP;
    const highTension = k.tension >= 70;
    k.tension = Math.max(0, k.tension - KITE_TUNING.snapCost);
    k.snapTimer = KITE_TUNING.snapActiveSeconds;
    k.snapCooldown = KITE_TUNING.snapCooldownSeconds;
    // Slight tactile tug along the taut string toward the parapet reel.
    k.y = clamp(k.y + 10, STAGE.playMinY, STAGE.playMaxY);
    rebuildStrings();

    const shearRadius = k.galeEdgeTimer > 0 ? KITE_TUNING.galeEdgeShearWidth : KITE_TUNING.baseShearWidth;
    const shearDamage = (k.galeEdgeTimer > 0 || highTension) ? 2 : 1;

    // 1. Cut enemy projectiles intersecting any active glass string (coalesced callout)!
    let cutDartCount = 0;
    let cutDartPts = 0;
    let cutDartX = 0;
    let cutDartY = 0;
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const p = state.projectiles[i];
      let cut = false;
      for (let s = 0; s < state.strings.length; s += 1) {
        const seg = state.strings[s];
        const hit = distanceToSegmentSq(p.x, p.y, seg.ax, seg.ay, seg.bx, seg.by);
        if (hit.distSq <= (p.radius + shearRadius) ** 2) {
          cut = true;
          break;
        }
      }
      if (cut) {
        state.projectiles.splice(i, 1);
        state.dartsCut += 1;
        const pts = DART_CUT_POINTS * effectiveScoreMult();
        state.score += pts;
        cutDartCount += 1;
        cutDartPts += pts;
        cutDartX += p.x;
        cutDartY += p.y;
        emitParticles(p.x, p.y, COLORS.stringSnap, 9, 80, 210, 'spark');
        events |= EVENT_SHEAR;
      }
    }
    if (cutDartCount > 0) {
      const label = cutDartCount > 1 ? `DART CUT x${cutDartCount} +${cutDartPts.toLocaleString('en-US')}` : `DART CUT +${cutDartPts.toLocaleString('en-US')}`;
      addCallout(label, cutDartX / cutDartCount, cutDartY / cutDartCount - 16, COLORS.stringSnap, 19, 0.78);
    }

    // 2. Shear clockwork rooks draped across the taut string(s)!
    const killedThisSnap = [];
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      let hitPoint = null;
      for (let s = 0; s < state.strings.length; s += 1) {
        const seg = state.strings[s];
        const hit = distanceToSegmentSq(e.x, e.y, seg.ax, seg.ay, seg.bx, seg.by);
        if (hit.distSq <= (e.radius + shearRadius) ** 2) {
          hitPoint = hit;
          break;
        }
      }
      if (!hitPoint) continue;

      e.hp -= shearDamage;
      e.hurtFlash = 0.2;
      events |= EVENT_SHEAR;
      state.shearBursts.push({
        x: e.x,
        y: e.y,
        radius: 16,
        maxRadius: 72,
        ttl: 0.28,
        maxTtl: 0.28,
        color: state.stormSurge.active ? COLORS.surgeCyan : COLORS.stringSnap,
      });

      if (e.hp <= 0) {
        state.enemies.splice(i, 1);
        killedThisSnap.push(e);
      } else {
        emitParticles(e.x, e.y, COLORS.gold, 10, 80, 200, 'spark');
        addCallout('CRACKED!', e.x, e.y - 24, COLORS.gold, 18, 0.65);
      }
    }

    if (killedThisSnap.length > 0) {
      const combo = killedThisSnap.length;
      state.rooksSheared += combo;
      state.waveCleared += combo;
      if (combo > state.bestSingleShear) state.bestSingleShear = combo;
      if (combo >= 2 && k.stormAnchorTimer > 0) state.twinMultiShears += 1;
      state.multiplierTimer = MULTIPLIER_DECAY_SECONDS;

      const comboFactor = combo === 1
        ? 1
        : combo === 2
          ? 1.75
          : combo === 3
            ? 2.5
            : combo === 4
              ? 3.5
              : combo === 5
                ? 4.5
                : Number((combo * 0.95).toFixed(2));
      const surgeMult = state.stormSurge.active ? STORM_SURGE_MULTIPLIER : 1;
      let totalSnapPoints = 0;
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < killedThisSnap.length; i += 1) {
        const victim = killedThisSnap[i];
        cx += victim.x;
        cy += victim.y;
        const pts = Math.round(victim.score * state.multiplier * surgeMult * comboFactor);
        totalSnapPoints += pts;
        emitParticles(victim.x, victim.y, ROOK_ARCHETYPES[victim.type].wingColor, 14, 90, 280, 'feather');
        emitParticles(victim.x, victim.y, COLORS.gold, 8, 70, 210, 'spark');
        spawnRibbon(victim.x, victim.y, RIBBON_BASE_POINTS);
        if (combo >= 2 && i < 3) {
          addCallout(`+${pts.toLocaleString('en-US')}`, victim.x, victim.y - 24, COLORS.parchment, 18, 0.82);
        }
        if (victim.type === 'lantern_bomber' && !highTension && combo === 1) {
          // Un-focused bomber kill vents 4 slow readable embers; full-tension or multi-shear defuses cleanly!
          for (let a = 0; a < 4; a += 1) {
            const ang = (a * Math.PI) / 2 + Math.PI / 4;
            spawnProjectile(victim.x, victim.y, Math.cos(ang) * 175, Math.sin(ang) * 175, 'ember', 'LANTERN BOMBER');
          }
        }
      }
      cx /= combo;
      cy /= combo;
      state.score += totalSnapPoints;

      const surgeChargeGain = combo >= 2 ? 20 + combo * 9 : 6;
      if (addStormSurgeCharge(state, surgeChargeGain, rng)) {
        events |= EVENT_SURGE;
      }

      if (combo >= 2) {
        events |= EVENT_MULTI_SHEAR;
        const label = combo === 2
          ? 'DOUBLE SHEAR!'
          : combo === 3
            ? 'TRIPLE SHEAR!'
            : combo === 4
              ? '4x QUAD SHEAR!'
              : combo === 5
                ? '5x PENTA SHEAR!'
                : `${combo}x HEXA SHEAR!`;
        const formulaParts = [`${combo} CUT x${comboFactor}`, `GRAZE x${state.multiplier}`];
        if (k.stormAnchorTimer > 0) formulaParts.push('TWIN-REEL');
        else if (k.galeEdgeTimer > 0) formulaParts.push('GALE-EDGE');
        if (state.stormSurge.active) formulaParts.push(`SURGE x${STORM_SURGE_MULTIPLIER}`);
        formulaParts.push(`+${totalSnapPoints.toLocaleString('en-US')}`);

        state.shearBanner = {
          headline: `${label}  +${totalSnapPoints.toLocaleString('en-US')}`,
          formula: formulaParts.join('  ·  '),
          accent: state.stormSurge.active ? COLORS.surgeCyan : combo >= 4 ? COLORS.gold : COLORS.stringSnap,
          ttl: 1.45,
          maxTtl: 1.45,
        };
        state.hitStop = Math.min(0.085, 0.035 + combo * 0.014);
        triggerShake(5 + combo * 2.1, 0.22);
        // Reward multi-shears with Wind-Crest drops placed cleanly away from the kite string!
        if (combo >= 3 || state.rooksSheared % 7 === 0) {
          const dropX = cx > STAGE.width * 0.5 ? Math.max(170, cx - 220) : Math.min(STAGE.width - 170, cx + 220);
          spawnCrest(dropX, clamp(cy + 16, STAGE.playMinY + 60, STAGE.playMaxY - 120));
        }
      } else {
        addCallout(`SHEAR +${totalSnapPoints.toLocaleString('en-US')}`, cx, cy - 22, COLORS.parchment, 20, 0.8);
        triggerShake(3.5, 0.1);
        if (state.rooksSheared % 9 === 0) {
          spawnCrest(cx, cy);
        }
      }
    }

    // 3. Shear damage against active Storm Boss!
    if (state.boss && state.boss.shearInvuln <= 0) {
      const b = state.boss;
      let bossHit = null;
      for (let s = 0; s < state.strings.length; s += 1) {
        const seg = state.strings[s];
        const hit = distanceToSegmentSq(b.x, b.y, seg.ax, seg.ay, seg.bx, seg.by);
        if (hit.distSq <= (b.radius + shearRadius + 24) ** 2) {
          bossHit = hit;
          break;
        }
      }
      if (bossHit) {
        const dmg = k.galeEdgeTimer > 0 ? 28 : 19;
        b.hp = Math.max(0, b.hp - dmg);
        b.shearInvuln = 0.36;
        b.hurtFlash = 0.24;
        state.multiplierTimer = MULTIPLIER_DECAY_SECONDS;
        const mult = effectiveScoreMult();
        const hitPts = 220 * mult;
        state.score += hitPts;
        if (addStormSurgeCharge(state, 22, rng)) {
          events |= EVENT_SURGE;
        }
        state.hitStop = 0.05;
        triggerShake(8, 0.2);
        emitParticles(bossHit.cx, bossHit.cy, COLORS.stringSnap, 18, 120, 300, 'spark');
        state.shearBursts.push({
          x: bossHit.cx,
          y: bossHit.cy,
          radius: 22,
          maxRadius: 96,
          ttl: 0.32,
          maxTtl: 0.32,
          color: state.stormSurge.active ? COLORS.surgeCyan : COLORS.stringSnap,
        });
        addCallout(`WING-HINGE SHEAR! -${dmg} (+${hitPts.toLocaleString('en-US')})`, bossHit.cx, bossHit.cy - 34, COLORS.stringSnap, 23, 0.95);
        events |= EVENT_SHEAR;

        if (b.hp <= 0) {
          const bossPts = b.score * mult;
          state.score += bossPts;
          state.bossesDefeated += 1;
          emitParticles(b.x, b.y, COLORS.threatBright, 40, 100, 380, 'feather');
          emitParticles(b.x, b.y, COLORS.gold, 28, 100, 340, 'spark');
          state.shearBanner = {
            headline: `${b.name} SHEARED!  +${bossPts.toLocaleString('en-US')}`,
            formula: `BOSS CLEAR  ·  GRAZE x${state.multiplier}${state.stormSurge.active ? `  ·  SURGE x${STORM_SURGE_MULTIPLIER}` : ''}`,
            accent: COLORS.gold,
            ttl: 1.9,
            maxTtl: 1.9,
          };
          spawnCrest(b.x - 120, b.y + 40, 'silk_shield');
          spawnCrest(b.x + 120, b.y + 40, 'storm_anchor');
          state.projectiles.length = 0;
          state.boss = null;
          state.hitStop = 0.1;
          triggerShake(14, 0.38);
          events |= EVENT_MULTI_SHEAR;
        }
      }
    }

    refreshFeats();
    return events;
  }

  function updateSpawning(dt, harmless) {
    const spec = state.waveSpec;
    if (state.boss) {
      // Varied escort rooks during boss fight for multi-type depth and graze fuel.
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.enemies.length < 4) {
        const pick = rng.pick(spec.pool);
        spawnRook(pick);
        state.spawnTimer = 2.0;
      }
      return 0;
    }

    const maxConcurrent = spec.maxConcurrent || 12;
    if (state.waveSpawned < spec.quota) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.enemies.length < maxConcurrent) {
        const remaining = spec.quota - state.waveSpawned;
        const slots = maxConcurrent - state.enemies.length;
        const doFormation = remaining >= 2 && slots >= 2 && rng.chance(spec.formationChance || 0.45);
        const kind = rng.pick(spec.pool);

        if (kind === 'storm_harrier' && remaining >= 2 && slots >= 2) {
          const yBand = rng.range(STAGE.playMinY + 80, STAGE.playMaxY - 140);
          spawnRook('storm_harrier', { x: -32, y: yBand });
          const rightHarrier = state.enemies[state.enemies.length - 1];
          rightHarrier.vx = Math.abs(rightHarrier.vx);
          rightHarrier.facing = 1;
          spawnRook('storm_harrier', { x: STAGE.width + 32, y: yBand + 48 });
          const pairHarrier = state.enemies[state.enemies.length - 1];
          pairHarrier.vx = -Math.abs(pairHarrier.vx);
          pairHarrier.facing = -1;
          state.waveSpawned += 2;
        } else if (doFormation) {
          // Spawn cohesive 2-3 rook shearable squad across mixed archetypes!
          const count = Math.min(remaining, slots, spec.wave >= 5 ? 3 : 2);
          const fromLeft = rng.chance(0.5);
          const baseY = rng.range(STAGE.playMinY + 60, STAGE.playMaxY - 200);
          for (let f = 0; f < count; f += 1) {
            const memberKind = f === 0 ? kind : rng.pick(spec.pool);
            if (memberKind === 'talon_diver' || memberKind === 'lantern_bomber') {
              spawnRook(memberKind, {
                x: clamp(220 + f * 290 + rng.range(-50, 50), 140, STAGE.width - 140),
                y: STAGE.hudHeight - 10 - f * 22,
              });
            } else {
              const sx = fromLeft ? -36 - f * 62 : STAGE.width + 36 + f * 62;
              const sy = clamp(baseY + (f - 1) * 58, STAGE.playMinY + 34, STAGE.playMaxY - 130);
              spawnRook(memberKind, { x: sx, y: sy });
              const spawned = state.enemies[state.enemies.length - 1];
              const dir = fromLeft ? 1 : -1;
              spawned.vx = Math.abs(spawned.vx) * dir;
              spawned.facing = dir;
            }
          }
          state.waveSpawned += count;
        } else {
          spawnRook(kind);
          state.waveSpawned += 1;
        }
        state.spawnTimer = spec.spawnInterval * rng.range(0.8, 1.15);
      }
      return 0;
    }

    // All wave rooks spawned — summon boss if this wave has one!
    if (spec.boss && !state.boss && state.enemies.length <= 2) {
      spawnBoss(spec.boss);
      return EVENT_BOSS;
    }

    // Advance wave once field is clear!
    if (!spec.boss && state.enemies.length === 0 && !harmless) {
      const waveBonus = 500 * state.wave;
      state.score += waveBonus;
      configureWave(state.wave + 1);
      addCallout(`WAVE ${state.wave}: ${state.waveSpec.title}`, STAGE.width * 0.5, 210, state.waveSpec.isStormSurge ? COLORS.surgeCyan : COLORS.gold, 28, 1.5);
      refreshFeats();
      return state.waveSpec.isStormSurge ? (EVENT_WAVE | EVENT_SURGE) : EVENT_WAVE;
    }
    if (spec.boss && state.boss === null && state.waveSpawned >= spec.quota && state.enemies.length === 0 && !harmless) {
      configureWave(state.wave + 1);
      addCallout(`WAVE ${state.wave}: ${state.waveSpec.title}`, STAGE.width * 0.5, 210, state.waveSpec.isStormSurge ? COLORS.surgeCyan : COLORS.gold, 28, 1.5);
      return state.waveSpec.isStormSurge ? (EVENT_WAVE | EVENT_SURGE) : EVENT_WAVE;
    }
    return 0;
  }

  function updateEnemies(dt, slowFactor, harmless) {
    let events = 0;
    const k = state.kite;
    const shearWidth = k.galeEdgeTimer > 0 ? KITE_TUNING.galeEdgeShearWidth : KITE_TUNING.baseShearWidth;

    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const edt = dt * slowFactor;
      e.phase += edt * 5.2;
      if (e.grazedCooldown > 0) e.grazedCooldown = Math.max(0, e.grazedCooldown - dt);
      if (e.hurtFlash > 0) e.hurtFlash = Math.max(0, e.hurtFlash - dt);

      if (e.type === 'iron_rook') {
        e.x += e.vx * edt;
        e.y += Math.sin(e.phase) * 72 * edt;
        e.y = clamp(e.y, STAGE.playMinY + 24, STAGE.playMaxY - 90);
        if (e.x < -90 || e.x > STAGE.width + 90) {
          // Wrap cleanly back across the harbour sky so wave quota stays snappy.
          e.vx = -e.vx;
          e.facing = e.vx >= 0 ? 1 : -1;
          e.x = clamp(e.x, -40, STAGE.width + 40);
          e.y = clamp(e.y + 42, STAGE.playMinY + 32, STAGE.playMaxY - 120);
        }
      } else if (e.type === 'talon_diver') {
        if (e.aiState === 'enter') {
          e.y += 140 * edt;
          if (e.y >= STAGE.playMinY + 62) {
            e.aiState = 'telegraph';
            e.aiTimer = ROOK_ARCHETYPES.talon_diver.telegraphSeconds;
            const dx = k.x - e.x;
            const dy = Math.max(80, k.y - e.y);
            const dist = Math.hypot(dx, dy) || 1;
            e.telegraph = { ux: dx / dist, uy: dy / dist, progress: 0 };
            e.facing = dx >= 0 ? 1 : -1;
          }
        } else if (e.aiState === 'telegraph') {
          e.aiTimer -= edt;
          if (e.telegraph) {
            e.telegraph.progress = 1 - Math.max(0, e.aiTimer / ROOK_ARCHETYPES.talon_diver.telegraphSeconds);
          }
          if (e.aiTimer <= 0 && e.telegraph) {
            e.aiState = 'dive';
            e.vx = e.telegraph.ux * ROOK_ARCHETYPES.talon_diver.speed;
            e.vy = e.telegraph.uy * ROOK_ARCHETYPES.talon_diver.speed;
          }
        } else {
          e.x += e.vx * edt;
          e.y += e.vy * edt;
          if (e.y > STAGE.parapetY + 20 || e.x < -80 || e.x > STAGE.width + 80) {
            e.aiState = 'enter';
            e.x = rng.range(130, STAGE.width - 130);
            e.y = STAGE.hudHeight - 12;
            e.vx = 0;
            e.vy = 120;
            e.telegraph = null;
          }
        }
      } else if (e.type === 'cinder_gull') {
        e.x += e.vx * edt;
        e.y += Math.sin(e.phase * 0.7) * 32 * edt;
        e.fireTimer -= edt;
        if (e.fireTimer <= 0 && e.x > 80 && e.x < STAGE.width - 80 && !harmless) {
          const leadX = (k.x - e.x) * 0.35;
          spawnProjectile(e.x, e.y + 18, clamp(leadX, -150, 150), 215, 'ember', 'CINDER GULL');
          e.fireTimer = ROOK_ARCHETYPES.cinder_gull.fireInterval;
        }
        if (e.x < -70 || e.x > STAGE.width + 70) {
          e.vx = -e.vx;
          e.facing = e.vx >= 0 ? 1 : -1;
          e.x = clamp(e.x, -30, STAGE.width + 30);
        }
      } else if (e.type === 'saw_shrike') {
        if (e.aiState === 'enter') {
          e.x += e.vx * 0.38 * edt;
          if (e.x > 120 && e.x < STAGE.width - 120) {
            e.aiState = 'telegraph';
            e.aiTimer = ROOK_ARCHETYPES.saw_shrike.telegraphSeconds;
            const dx = k.x - e.x;
            const dy = k.y - e.y;
            const dist = Math.hypot(dx, dy) || 1;
            e.telegraph = { ux: dx / dist, uy: dy / dist, progress: 0 };
            e.facing = dx >= 0 ? 1 : -1;
          }
        } else if (e.aiState === 'telegraph') {
          e.aiTimer -= edt;
          if (e.telegraph) {
            e.telegraph.progress = 1 - Math.max(0, e.aiTimer / ROOK_ARCHETYPES.saw_shrike.telegraphSeconds);
          }
          if (e.aiTimer <= 0 && e.telegraph) {
            e.aiState = 'slash';
            e.vx = e.telegraph.ux * ROOK_ARCHETYPES.saw_shrike.speed;
            e.vy = e.telegraph.uy * ROOK_ARCHETYPES.saw_shrike.speed;
            e.aiTimer = 0.85;
          }
        } else {
          e.x += e.vx * edt;
          e.y += e.vy * edt;
          e.aiTimer -= edt;
          if (e.aiTimer <= 0 || e.x < -70 || e.x > STAGE.width + 70 || e.y < STAGE.hudHeight - 40 || e.y > STAGE.parapetY) {
            e.aiState = 'enter';
            e.x = e.x < STAGE.width * 0.5 ? -26 : STAGE.width + 26;
            e.y = rng.range(STAGE.playMinY + 50, STAGE.playMaxY - 140);
            e.vx = (e.x < 0 ? 1 : -1) * ROOK_ARCHETYPES.saw_shrike.speed;
            e.vy = 0;
            e.telegraph = null;
          }
        }
      } else if (e.type === 'lantern_bomber') {
        e.x += (e.vx + Math.sin(e.phase * 0.6) * 42) * edt;
        e.y += e.vy * edt;
        if (e.x < 80) e.vx = Math.abs(e.vx) + 18;
        if (e.x > STAGE.width - 80) e.vx = -Math.abs(e.vx) - 18;
        if (e.y > STAGE.playMaxY - 40) {
          // Reaches low harbour — rises again while puffing 4 radial embers!
          e.vy = -Math.abs(e.vy);
          if (!harmless) {
            for (let a = 0; a < 4; a += 1) {
              const ang = (a * Math.PI) / 2;
              spawnProjectile(e.x, e.y, Math.cos(ang) * 165, Math.sin(ang) * 165, 'ember', 'LANTERN BOMBER');
            }
          }
        } else if (e.y < STAGE.playMinY + 34 && e.vy < 0) {
          e.vy = Math.abs(e.vy);
        }
      } else if (e.type === 'storm_harrier') {
        e.x += e.vx * edt;
        e.y += Math.cos(e.phase * 1.1) * 95 * edt;
        e.y = clamp(e.y, STAGE.playMinY + 30, STAGE.playMaxY - 70);
        if (e.x < -70 || e.x > STAGE.width + 70) {
          e.vx = -e.vx;
          e.facing = e.vx >= 0 ? 1 : -1;
          e.x = clamp(e.x, -30, STAGE.width + 30);
        }
      }

      // Check whether this rook currently crosses a kite string (diegetic "CUT READY" highlight!).
      e.onString = false;
      for (let s = 0; s < state.strings.length; s += 1) {
        const seg = state.strings[s];
        const hit = distanceToSegmentSq(e.x, e.y, seg.ax, seg.ay, seg.bx, seg.by);
        if (hit.distSq <= (e.radius + shearWidth) ** 2) {
          e.onString = true;
          e.stringHitX = hit.cx;
          e.stringHitY = hit.cy;
          break;
        }
      }

      if (harmless) continue;

      // Check lethal core hit vs Close-Graze halo!
      const dist = Math.hypot(e.x - k.x, e.y - k.y);
      if (dist < e.radius + KITE_TUNING.hurtRadius) {
        events |= applyDamageToKite(e.name, e.deathVerb, e.x, e.y);
        if (events & EVENT_OVER) return events;
      } else if (dist < e.radius + KITE_TUNING.grazeRadius && e.grazedCooldown <= 0) {
        e.grazedCooldown = 0.55;
        events |= EVENT_GRAZE | awardGraze(e.x, e.y);
      }
    }

    return events;
  }

  function updateBoss(dt, slowFactor, harmless) {
    const b = state.boss;
    if (!b) return 0;
    let events = 0;
    const edt = dt * slowFactor;
    const k = state.kite;
    const shearWidth = k.galeEdgeTimer > 0 ? KITE_TUNING.galeEdgeShearWidth : KITE_TUNING.baseShearWidth;

    b.wingPhase += edt * 4.4;
    if (b.shearInvuln > 0) b.shearInvuln = Math.max(0, b.shearInvuln - dt);
    if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);
    if (b.grazedCooldown > 0) b.grazedCooldown = Math.max(0, b.grazedCooldown - dt);

    if (b.aiState === 'patrol') {
      b.x += b.vx * edt;
      b.y = STAGE.playMinY + 112 + Math.sin(b.wingPhase * 0.7) * 26;
      if (b.x < 210) b.vx = Math.abs(b.vx);
      if (b.x > STAGE.width - 210) b.vx = -Math.abs(b.vx);
      b.aiTimer -= edt;
      if (b.aiTimer <= 0) {
        b.aiState = 'telegraph_volley';
        b.aiTimer = 0.75;
        const aimAngle = Math.atan2(k.y - b.y, k.x - b.x);
        b.telegraphArc = { centerAngle: aimAngle, spread: 1.05, progress: 0 };
      }
    } else if (b.aiState === 'telegraph_volley') {
      b.aiTimer -= edt;
      if (b.telegraphArc) {
        b.telegraphArc.progress = 1 - Math.max(0, b.aiTimer / 0.75);
      }
      if (b.aiTimer <= 0 && b.telegraphArc) {
        if (!harmless) {
          const count = b.volleyCount;
          const start = b.telegraphArc.centerAngle - b.telegraphArc.spread * 0.5;
          const step = count > 1 ? b.telegraphArc.spread / (count - 1) : 0;
          for (let i = 0; i < count; i += 1) {
            const ang = start + step * i;
            spawnProjectile(b.x, b.y + 22, Math.cos(ang) * 270, Math.sin(ang) * 270, 'feather', b.name);
          }
        }
        b.telegraphArc = null;
        b.aiState = 'patrol';
        b.aiTimer = b.volleyCooldown;
      }
    }

    // String intersection indicator for boss!
    b.onString = false;
    for (let s = 0; s < state.strings.length; s += 1) {
      const seg = state.strings[s];
      const hit = distanceToSegmentSq(b.x, b.y, seg.ax, seg.ay, seg.bx, seg.by);
      if (hit.distSq <= (b.radius + shearWidth + 24) ** 2) {
        b.onString = true;
        b.stringHitX = hit.cx;
        b.stringHitY = hit.cy;
        break;
      }
    }

    if (!harmless) {
      const dist = Math.hypot(b.x - k.x, b.y - k.y);
      if (dist < b.radius + KITE_TUNING.hurtRadius) {
        events |= applyDamageToKite(b.name, `Collided with ${b.name}'s iron fuselage`, b.x, b.y);
      } else if (dist < b.radius + KITE_TUNING.grazeRadius + 20 && b.grazedCooldown <= 0) {
        b.grazedCooldown = 0.65;
        events |= EVENT_GRAZE | awardGraze(b.x, b.y);
      }
    }
    return events;
  }

  function updateProjectiles(dt, slowFactor, harmless) {
    let events = 0;
    const k = state.kite;
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const p = state.projectiles[i];
      const pdt = dt * slowFactor;
      p.age += pdt;
      p.ttl -= pdt;
      p.x += p.vx * pdt;
      p.y += p.vy * pdt;
      if (p.kind === 'ember') p.vy += 80 * pdt;

      if (p.ttl <= 0 || p.x < -40 || p.x > STAGE.width + 40 || p.y < STAGE.hudHeight - 40 || p.y > STAGE.parapetY + 24) {
        state.projectiles.splice(i, 1);
        continue;
      }
      if (harmless) continue;

      const dist = Math.hypot(p.x - k.x, p.y - k.y);
      if (dist < p.radius + KITE_TUNING.hurtRadius) {
        const label = p.kind === 'feather' ? `${p.sourceName} FEATHER-VOLLEY` : `${p.sourceName} EMBER-NUT`;
        const detail = p.kind === 'feather'
          ? `Struck by ${p.sourceName} feather-volley projectile`
          : `Hit by falling ember-nut dropped by ${p.sourceName}`;
        events |= applyDamageToKite(label, detail, p.x, p.y);
        state.projectiles.splice(i, 1);
        if (events & EVENT_OVER) return events;
      } else if (!p.grazed && dist < p.radius + KITE_TUNING.grazeRadius) {
        p.grazed = true;
        events |= EVENT_GRAZE | awardGraze(p.x, p.y);
      }
    }
    return events;
  }

  function updatePickupsAndFx(dt, harmless) {
    let events = 0;
    const k = state.kite;

    // Gold Wind-Ribbons (magnetize briskly toward kite, especially on Snap-Shear!).
    for (let i = state.ribbons.length - 1; i >= 0; i -= 1) {
      const r = state.ribbons[i];
      r.phase += dt * 7;
      r.ttl -= dt;
      const dx = k.x - r.x;
      const dy = k.y - r.y;
      const dist = Math.hypot(dx, dy) || 1;
      const magnet = k.snapTimer > 0 ? KITE_TUNING.ribbonMagnetRadius * 1.9 : KITE_TUNING.ribbonMagnetRadius;
      if (dist < magnet) {
        const pull = 460;
        r.vx += (dx / dist) * pull * dt * 6;
        r.vy += (dy / dist) * pull * dt * 6;
      } else {
        r.vy += 120 * dt;
        r.vx *= 0.98;
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      if (!harmless && dist < 34) {
        const pts = r.value * effectiveScoreMult();
        state.score += pts;
        state.multiplierTimer = Math.min(MULTIPLIER_DECAY_SECONDS, state.multiplierTimer + 0.65);
        emitParticles(r.x, r.y, COLORS.gold, 5, 60, 140, 'spark');
        state.ribbons.splice(i, 1);
        refreshFeats();
        continue;
      }
      if (r.ttl <= 0 || r.y > STAGE.parapetY + 20) {
        state.ribbons.splice(i, 1);
      }
    }

    // Wind-Crest Power-Ups!
    for (let i = state.crests.length - 1; i >= 0; i -= 1) {
      const c = state.crests[i];
      c.phase += dt * 4.5;
      c.ttl -= dt;
      c.y += c.vy * dt;
      c.x += Math.sin(c.phase) * 26 * dt;
      const dist = Math.hypot(c.x - k.x, c.y - k.y);
      if (!harmless && dist < 44) {
        const spec = CREST_CATALOG[c.id];
        if (c.id === 'gale_edge') k.galeEdgeTimer = spec.duration;
        else if (c.id === 'storm_anchor') k.stormAnchorTimer = spec.duration;
        else if (c.id === 'silk_shield') k.shieldActive = true;
        else if (c.id === 'wind_lull') k.windLullTimer = spec.duration;
        state.score += 300 * effectiveScoreMult();
        emitParticles(c.x, c.y, c.color, 16, 100, 260, 'spark');
        addCallout(`${c.name} · ${c.shortText}!`, c.x, c.y - 26, c.color, 23, 1.35);
        state.crests.splice(i, 1);
        events |= EVENT_CREST;
        refreshFeats();
        continue;
      }
      if (c.ttl <= 0 || c.y > STAGE.parapetY) {
        state.crests.splice(i, 1);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.ttl -= dt;
      if (pt.ttl <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy = pt.vy * 0.96 + 90 * dt;
      pt.rotation += pt.vRot * dt;
    }

    for (let i = state.callouts.length - 1; i >= 0; i -= 1) {
      const co = state.callouts[i];
      co.ttl -= dt;
      if (co.ttl <= 0) {
        state.callouts.splice(i, 1);
        continue;
      }
      co.y += co.vy * dt;
      co.vy *= 0.94;
    }

    for (let i = state.shearBursts.length - 1; i >= 0; i -= 1) {
      const sb = state.shearBursts[i];
      sb.ttl -= dt;
      if (sb.ttl <= 0) {
        state.shearBursts.splice(i, 1);
        continue;
      }
      const p = 1 - sb.ttl / sb.maxTtl;
      sb.radius = 16 + (sb.maxRadius - 16) * p;
    }

    if (state.featToast) {
      state.featToast.ttl -= dt;
      if (state.featToast.ttl <= 0) state.featToast = null;
    }
    if (state.lastHitBanner) {
      state.lastHitBanner.ttl -= dt;
      if (state.lastHitBanner.ttl <= 0) state.lastHitBanner = null;
    }
    if (state.shearBanner) {
      state.shearBanner.ttl -= dt;
      if (state.shearBanner.ttl <= 0) state.shearBanner = null;
    }
    return events;
  }

  function locateNearestThreat() {
    const k = state.kite;
    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < state.enemies.length; i += 1) {
      const e = state.enemies[i];
      const d = Math.hypot(e.x - k.x, e.y - k.y) - e.radius;
      if (d < bestDist) {
        bestDist = d;
        best = { x: e.x, y: e.y, radius: e.radius, dist: d, label: e.name };
      }
    }
    for (let i = 0; i < state.projectiles.length; i += 1) {
      const p = state.projectiles[i];
      const d = Math.hypot(p.x - k.x, p.y - k.y) - p.radius;
      // Only let a small projectile override an enemy lock if it is immediately close (< 48px) and closer than the enemy.
      if (d < 48 && d < bestDist - 40) {
        bestDist = d;
        best = { x: p.x, y: p.y, radius: p.radius + 4, dist: d, label: p.kind === 'feather' ? 'FEATHER' : 'EMBER' };
      }
    }
    if (state.boss) {
      const b = state.boss;
      const d = Math.hypot(b.x - k.x, b.y - k.y) - b.radius;
      if (d < bestDist) {
        bestDist = d;
        best = { x: b.x, y: b.y, radius: b.radius + 10, dist: d, label: b.name };
      }
    }
    state.nearestThreat = best && bestDist < 340 ? best : null;
  }

  /**
   * Advance the simulation by one fixed 1/60s step.
   * inputFrame: { moveX, moveY, pointerActive, pointerX, pointerY, snapPressed }
   */
  function step(dt, inputFrame, harmless = false) {
    let events = 0;
    state.elapsed += dt;

    if (state.waveBannerTimer > 0) state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.shakeTime === 0) state.shakeIntensity = 0;
    }

    // Brief tactile hit-stop freezes actors while keeping micro-shake & nearest-threat lock crisp.
    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      locateNearestThreat();
      return events;
    }

    const k = state.kite;
    if (k.invuln > 0) k.invuln = Math.max(0, k.invuln - dt);
    if (k.snapTimer > 0) k.snapTimer = Math.max(0, k.snapTimer - dt);
    if (k.snapCooldown > 0) k.snapCooldown = Math.max(0, k.snapCooldown - dt);
    if (k.galeEdgeTimer > 0) k.galeEdgeTimer = Math.max(0, k.galeEdgeTimer - dt);
    if (k.stormAnchorTimer > 0) k.stormAnchorTimer = Math.max(0, k.stormAnchorTimer - dt);
    if (k.windLullTimer > 0) k.windLullTimer = Math.max(0, k.windLullTimer - dt);
    if (k.grazeFlash > 0) k.grazeFlash = Math.max(0, k.grazeFlash - dt);

    // Tension regen (accelerated during Storm Surge!).
    const tensionRate = KITE_TUNING.tensionRegenPerSec * (state.stormSurge.active ? STORM_SURGE_TENSION_BOOST : 1);
    k.tension = Math.min(KITE_TUNING.maxTension, k.tension + tensionRate * dt);
    updateStormSurge(state, dt, rng);

    // Multiplier decay timer.
    if (state.multiplierTimer > 0) {
      state.multiplierTimer = Math.max(0, state.multiplierTimer - dt);
      if (state.multiplierTimer === 0 && state.grazePips > 0) {
        state.grazePips = Math.max(0, state.grazePips - 3);
        const tier = tierForPips(state.grazePips);
        state.multiplier = tier.multiplier;
        state.multiplierLabel = tier.label;
        if (state.grazePips > 0) state.multiplierTimer = MULTIPLIER_DECAY_SECONDS * 0.55;
      }
    }

    // Same-frame kite steering: keyboard OR mouse pointer seamlessly!
    const prevX = k.x;
    const prevY = k.y;
    if (inputFrame.moveX !== 0 || inputFrame.moveY !== 0) {
      let mx = inputFrame.moveX;
      let my = inputFrame.moveY;
      const len = Math.hypot(mx, my) || 1;
      mx /= len;
      my /= len;
      k.x += mx * KITE_TUNING.keyboardSpeed * dt;
      k.y += my * KITE_TUNING.keyboardSpeed * dt;
    } else if (inputFrame.pointerActive) {
      const alpha = 1 - Math.exp(-KITE_TUNING.mouseFollowRate * dt);
      k.x += (inputFrame.pointerX - k.x) * alpha;
      k.y += (inputFrame.pointerY - k.y) * alpha;
    }

    // Subtle atmospheric crosswind drift (readily counter-steerable).
    if (!harmless && state.waveSpec.wind !== 0) {
      k.x += state.waveSpec.wind * 0.25 * dt;
    }

    k.x = clamp(k.x, STAGE.playMarginX, STAGE.width - STAGE.playMarginX);
    k.y = clamp(k.y, STAGE.playMinY, STAGE.playMaxY);
    k.vx = (k.x - prevX) / dt;
    k.vy = (k.y - prevY) / dt;
    k.tilt = clamp(k.vx * 0.00085, -0.45, 0.45);

    // Brass parapet reel rolls smoothly beneath the kite so diagonal sweeps carve flocks!
    const reelTargetX = clamp(k.x, 96, STAGE.width - 96);
    const reelAlpha = 1 - Math.exp(-KITE_TUNING.reelFollowRate * dt);
    const prevReelX = state.reel.x;
    state.reel.x += (reelTargetX - state.reel.x) * reelAlpha;
    state.reel.vx = (state.reel.x - prevReelX) / dt;
    state.reel.spin += state.reel.vx * dt * 0.09 + (k.snapTimer > 0 ? 18 * dt : 0);

    // Flowing silk tail kinematics.
    if (k.tailPoints.length > 0) {
      k.tailPoints[0].x = k.x;
      k.tailPoints[0].y = k.y + 16;
      for (let i = 1; i < k.tailPoints.length; i += 1) {
        const prev = k.tailPoints[i - 1];
        const curr = k.tailPoints[i];
        curr.x += (prev.x - curr.x + Math.sin(state.elapsed * 9 + i) * 10 + state.waveSpec.wind * 0.14) * Math.min(1, dt * 18);
        curr.y += (prev.y + 10 - curr.y) * Math.min(1, dt * 18);
      }
    }

    rebuildStrings();

    if (inputFrame.snapPressed && !harmless) {
      events |= executeSnapShear();
    }

    const slowFactor = k.windLullTimer > 0 ? 0.45 : 1.0;
    events |= updateSpawning(dt, harmless);
    events |= updateEnemies(dt, slowFactor, harmless);
    if (events & EVENT_OVER) {
      locateNearestThreat();
      return events;
    }
    events |= updateBoss(dt, slowFactor, harmless);
    if (events & EVENT_OVER) {
      locateNearestThreat();
      return events;
    }
    events |= updateProjectiles(dt, slowFactor, harmless);
    events |= updatePickupsAndFx(dt, harmless);
    locateNearestThreat();

    return events;
  }

  reset();

  return {
    state,
    reset,
    step,
    configureWave,
    spawnRook,
    spawnBoss,
    spawnProjectile,
    spawnCrest,
    spawnRibbon,
    awardGraze,
    executeSnapShear,
    applyDamageToKite,
    addCallout,
    emitParticles,
    rebuildStrings,
    refreshFeats,
    triggerStormSurge(duration = STORM_SURGE_DURATION, waveForced = false) {
      return activateStormSurge(state, duration, waveForced, rng);
    },
    spawnSurgeBolt(customX = null) {
      spawnSurgeBolt(state.stormSurge, rng, customX);
    },
  };
}
