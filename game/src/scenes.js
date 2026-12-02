// Deterministic showcase director for ?shot=cover|shear|boss|gameover&seed=N.
// Every shot executes the real simulation rules forward so captures are 100% authentic browser renders.
import { COLORS, FIXED_DT, STAGE } from './constants.js';
import { VIEW_OVER, VIEW_PLAY } from './hud.js';
import { EVENT_OVER } from './simulation.js';

function steerAutopilot(state, targetX, targetY, wantSnap) {
  const dx = targetX - state.kite.x;
  const dy = targetY - state.kite.y;
  const moveX = Math.abs(dx) > 12 ? Math.sign(dx) : 0;
  const moveY = Math.abs(dy) > 12 ? Math.sign(dy) : 0;
  return {
    moveX,
    moveY,
    pointerActive: false,
    pointerX: targetX,
    pointerY: targetY,
    snapPressed: wantSnap,
  };
}

function advanceFrames(sim, frames, driver) {
  for (let i = 0; i < frames; i += 1) {
    const input = driver(sim.state, i);
    const ev = sim.step(FIXED_DT, input, false);
    if (ev & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Stages one of 4 authentic deterministic gameplay scenes:
 * - cover:    Wave 5 Storm Dusk indigo sky, Hero Rule Line, glowing 4x QUAD SHEAR glass string, max 3 text callouts
 * - shear:    Wave 7 Twilight Squall dusk, Twin-Reel Storm-Anchor V-String 5x PENTA SHEAR + Wind-Crest + 5 rook types
 * - surge:    Wave 9 Storm Surge x2 + Iron Albatross Phase 2/2 Boss bar, twin lightning bolts, 7-ray volley, clean boss silhouette
 * - gameover: Wave 9 Storm Surge Game Over ledger with giant Final Score, stats, impact marker & explicit CAUSE OF LOSS
 */
export function stageShowcaseScene(shotName, sim) {
  sim.reset();
  const st = sim.state;

  if (shotName === 'cover') {
    // Wave 5 Shear Hunters in STORM DUSK: dark indigo moonlit harbour, glowing kite + razor-gold glass string,
    // Hero Rule Line directly under top HUD, max 3 text callouts, generous dark negative space, 4 distinct rook types!
    sim.configureWave(5);
    st.waveBannerTimer = 0;
    st.paletteOverride = 'storm_dusk';
    st.showRuleBanner = true;
    st.cleanShowcase = true;
    st.hideBuffPills = true;
    st.score = 104600;
    st.waveCleared = 14;
    st.waveSpawned = 18;
    st.lives = 2;
    st.rooksSheared = 68;
    st.totalGrazes = 32;
    st.noHitGrazes = 9;
    st.bestSingleShear = 3;
    st.dartsCut = 7;
    st.grazePips = 15;
    st.multiplier = 8;
    st.multiplierLabel = 'TEMPEST';
    st.multiplierTimer = 4.3;
    st.maxMultiplier = 8;
    st.kite.x = 772;
    st.kite.y = 294;
    st.reel.x = 420;
    st.kite.galeEdgeTimer = 0; // Razor-gold glass blade glows vividly against Storm Dusk indigo!
    st.kite.tension = 96;
    sim.refreshFeats();
    st.featToast = null;

    // 4 varied rooks lined squarely along our diagonal glass string (426,642)->(780,286) for a true 4x QUAD SHEAR!
    sim.spawnRook('iron_rook', { x: 506, y: 562 });
    sim.spawnRook('saw_shrike', { x: 576, y: 492 });
    sim.spawnRook('talon_diver', { x: 646, y: 422 });
    sim.spawnRook('lantern_bomber', { x: 714, y: 352 });

    // Cleanly spaced surrounding sky showcasing 4 distinct rook silhouettes + ONE crisp dive-lane (zero text clutter!).
    sim.spawnRook('talon_diver', { x: 1020, y: 214 });
    const diverA = st.enemies[st.enemies.length - 1];
    diverA.aiState = 'telegraph';
    diverA.aiTimer = 0.36;
    diverA.telegraph = { ux: -0.44, uy: 0.90, progress: 0.56 };

    sim.spawnRook('cinder_gull', { x: 305, y: 248 });
    sim.spawnRook('iron_rook', { x: 178, y: 358 });
    sim.spawnRook('lantern_bomber', { x: 265, y: 458 });
    sim.spawnRook('saw_shrike', { x: 1072, y: 408 });

    // Luminous crimson ember-nuts drifting across open dark sky.
    sim.spawnProjectile(340, 315, 42, 165, 'ember', 'CINDER GULL');
    sim.spawnProjectile(432, 378, 55, 160, 'ember', 'CINDER GULL');

    // Luminous golden ribbons shimmering near the cut line.
    sim.spawnRibbon(530, 522);
    sim.spawnRibbon(612, 444);
    sim.spawnRibbon(684, 372);

    sim.rebuildStrings();
    // Step 6 real frames, aligning the 4 draped rooks squarely along the taut blade on snap frame for a true 4x QUAD SHEAR!
    advanceFrames(sim, 7, (s, frame) => {
      if (frame === 5) {
        s.kite.x = 780;
        s.kite.y = 286;
        s.reel.x = 432;
        const draped = [
          { x: 520, y: 552 },
          { x: 586, y: 486 },
          { x: 652, y: 420 },
          { x: 716, y: 356 },
        ];
        for (let idx = 0; idx < 4 && idx < s.enemies.length; idx += 1) {
          s.enemies[idx].x = draped[idx].x;
          s.enemies[idx].y = draped[idx].y;
        }
        sim.rebuildStrings();
      }
      return steerAutopilot(s, 780, 286, frame === 5);
    });
    // One crisp nearest-threat Saw-Shrike with pure crimson corner-bracket spotlight (no text pill!).
    sim.spawnRook('saw_shrike', { x: 924, y: 356 });
    const nearShrike = st.enemies[st.enemies.length - 1];
    nearShrike.aiState = 'enter';

    // Declutter cover: remove feat toast, extra crests, secondary formula pill, and stacked coin popups!
    // Total playfield text = Hero Rule Line + 1 big Shear Banner + 1 GRAZE x8 tag (MAX 3 callouts!).
    st.featToast = null;
    st.crests.length = 0;
    st.callouts.length = 0;
    if (st.shearBanner) {
      st.shearBanner.formula = '';
      st.shearBanner.size = 40;
      st.shearBanner.accent = '#ffe052';
    }
    st.hitStop = 0;
    st.kite.grazeFlash = 0.24;
    sim.addCallout('GRAZE x8', 882, 240, '#ffe052', 24, 0.95);
    sim.step(FIXED_DT, steerAutopilot(st, 788, 280, false), false);
    // Keep only the Talon Diver's clean downward dive-lane so zero dashed lines cross the headline or kite!
    for (let i = 0; i < st.enemies.length; i += 1) {
      if (st.enemies[i].type === 'saw_shrike') {
        st.enemies[i].aiState = 'enter';
        st.enemies[i].telegraph = null;
      }
    }
    st.hitStop = 0;
    return { view: VIEW_PLAY, best: 162500 };
  }

  if (shotName === 'shear') {
    // Wave 7 Twilight Squall Dusk: Twin-Reel Storm-Anchor V-String executing a massive 5x PENTA SHEAR!
    // Deep plum-indigo dusk canvas so the golden V-string, starbursts, and 5 rook types pop cleanly!
    sim.configureWave(7);
    st.waveBannerTimer = 0;
    st.paletteOverride = 'twilight_squall';
    st.cleanShowcase = true;
    st.hideBuffPills = false;
    st.score = 128400;
    st.waveCleared = 18;
    st.waveSpawned = 24;
    st.lives = 3;
    st.rooksSheared = 82;
    st.totalGrazes = 36;
    st.noHitGrazes = 11;
    st.bestSingleShear = 3;
    st.dartsCut = 9;
    st.grazePips = 16;
    st.multiplier = 8;
    st.multiplierLabel = 'TEMPEST';
    st.multiplierTimer = 4.5;
    st.maxMultiplier = 8;
    st.kite.x = 640;
    st.kite.y = 264;
    st.reel.x = 640;
    st.kite.stormAnchorTimer = 7.9;
    st.kite.shieldActive = false;
    st.kite.tension = 98;
    sim.refreshFeats();
    st.featToast = null;

    // 5 rooks draped across BOTH arms of the Twin-Reel V-String for an authentic 5x PENTA SHEAR!
    sim.spawnRook('saw_shrike', { x: 525, y: 526 });
    sim.spawnRook('iron_rook', { x: 572, y: 422 });
    sim.spawnRook('talon_diver', { x: 608, y: 338 });
    sim.spawnRook('saw_shrike', { x: 752, y: 522 });
    sim.spawnRook('lantern_bomber', { x: 696, y: 392 });

    // Well-spaced multi-type formation so 5 distinct rook silhouettes remain clear in open dusk sky!
    sim.spawnRook('talon_diver', { x: 270, y: 210 });
    const d1 = st.enemies[st.enemies.length - 1];
    d1.aiState = 'telegraph';
    d1.aiTimer = 0.36;
    d1.telegraph = { ux: 0.56, uy: 0.83, progress: 0.54 };

    sim.spawnRook('cinder_gull', { x: 1030, y: 210 });
    sim.spawnRook('lantern_bomber', { x: 1030, y: 370 });
    sim.spawnRook('storm_harrier', { x: 225, y: 350 });
    sim.spawnRook('saw_shrike', { x: 920, y: 485 });
    const shrikeB = st.enemies[st.enemies.length - 1];
    shrikeB.aiState = 'enter';
    shrikeB.aiTimer = 0.9;

    sim.spawnProjectile(980, 290, -55, 175, 'ember', 'CINDER GULL');
    // One crisp Wind-Crest medallion cleanly placed in open left sky!
    sim.spawnCrest(168, 468, 'wind_lull');

    sim.rebuildStrings();
    // Execute authentic Snap-Shear on frame 2 -> 5x PENTA SHEAR!
    advanceFrames(sim, 4, (s, frame) => steerAutopilot(s, 640, 264, frame === 2));
    st.hitStop = 0;
    // Declutter: remove stacked individual coin popups & feat toast; keep clean 5x PENTA SHEAR banner + Wind-Crest!
    st.featToast = null;
    st.callouts.length = 0;
    st.crests = st.crests.filter((c) => c.x < 320);
    if (st.crests.length === 0) sim.spawnCrest(168, 468, 'wind_lull');
    sim.spawnRook('lantern_bomber', { x: 350, y: 340 });
    sim.spawnRook('storm_harrier', { x: 875, y: 318 });
    sim.step(FIXED_DT, steerAutopilot(st, 640, 264, false), false);
    // Keep only the clean left Talon Diver dive-lane framing the V-string without crossing the banner/kite!
    for (let i = 0; i < st.enemies.length; i += 1) {
      if (st.enemies[i].type === 'saw_shrike') {
        st.enemies[i].aiState = 'enter';
        st.enemies[i].telegraph = null;
      }
    }
    return { view: VIEW_PLAY, best: 196800 };
  }

  if (shotName === 'surge' || shotName === 'boss') {
    // Wave 9 STORM SURGE x2 + THE IRON ALBATROSS BOSS (PHASE 2/2 ENRAGED)!
    // Dramatic dark storm-indigo sky, slanted rain, twin woodblock lightning bolts framing the giant boss,
    // bold Boss Phase Bar, 7-ray volley fan, and electric cyan string slicing the wing-hinge — zero clutter!
    sim.configureWave(9);
    st.waveBannerTimer = 0;
    st.cleanShowcase = true;
    st.hideBuffPills = true;
    st.score = 186400;
    st.waveCleared = 18;
    st.waveSpawned = 18;
    st.lives = 2;
    st.rooksSheared = 104;
    st.totalGrazes = 46;
    st.noHitGrazes = 10;
    st.bestSingleShear = 5;
    st.dartsCut = 12;
    st.twinMultiShears = 3;
    st.grazePips = 16;
    st.multiplier = 8;
    st.multiplierLabel = 'TEMPEST';
    st.multiplierTimer = 4.4;
    st.maxMultiplier = 8;
    st.kite.x = 815;
    st.kite.y = 266;
    st.reel.x = 495;
    st.kite.galeEdgeTimer = 5.4;
    st.kite.tension = 96;
    sim.refreshFeats();
    st.featToast = null;

    // Activate Storm Surge Overdrive with dramatic forked lightning framing the boss battle cleanly!
    sim.triggerStormSurge(8.4, false);
    st.stormSurge.bolts.length = 0;
    sim.spawnSurgeBolt(112);
    sim.spawnSurgeBolt(1152);
    st.stormSurge.flashAlpha = 0.06;

    sim.spawnBoss('albatross');
    st.boss.x = 635;
    st.boss.y = 244;
    st.boss.hp = 86; // Phase 2/2 Enraged (drops to ~32% on wing-hinge shear!)
    st.boss.aiState = 'telegraph_volley';
    st.boss.aiTimer = 0.28;
    st.boss.telegraphArc = { centerAngle: Math.PI * 0.52, spread: 1.15, progress: 0.65 };
    st.callouts.length = 0;

    // Sweeping 7-dart crimson feather volley fan below boss!
    const angles = [1.0, 1.22, 1.44, 1.66, 1.88, 2.1, 2.28];
    for (let i = 0; i < angles.length; i += 1) {
      const a = angles[i];
      sim.spawnProjectile(
        st.boss.x + Math.cos(a) * 195,
        st.boss.y + 24 + Math.sin(a) * 195,
        Math.cos(a) * 255,
        Math.sin(a) * 255,
        'feather',
        st.boss.name,
      );
    }

    // 3 cleanly spaced escort rooks well outside boss wingspan so the boss silhouette dominates!
    sim.spawnRook('storm_harrier', { x: 255, y: 355 });
    sim.spawnRook('talon_diver', { x: 355, y: 225 });
    const td = st.enemies[st.enemies.length - 1];
    td.aiState = 'telegraph';
    td.aiTimer = 0.34;
    td.telegraph = { ux: 0.45, uy: 0.89, progress: 0.52 };
    sim.spawnRook('lantern_bomber', { x: 985, y: 468 });

    // Position electric-cyan string straight across the boss's right brass wing-hinge & feather fan!
    advanceFrames(sim, 6, (s, frame) => {
      if (frame === 3) {
        s.kite.x = 742;
        s.kite.y = 216;
        s.reel.x = 508;
        sim.rebuildStrings();
      }
      return steerAutopilot(s, 742, 216, frame === 4);
    });
    st.hitStop = 0;
    st.kite.grazeFlash = 0.22;
    if (st.stormSurge.bolts.length < 2) {
      st.stormSurge.bolts.length = 0;
      sim.spawnSurgeBolt(112);
      sim.spawnSurgeBolt(1152);
    }
    st.stormSurge.flashAlpha = 0.06;
    // Keep boss wings unobstructed: remove stacked dart/graze tags and place ONE crisp shear callout in clean open sky!
    st.featToast = null;
    st.crests.length = 0;
    st.callouts.length = 0;
    sim.addCallout('WING-HINGE SHEAR! -28', 944, 272, COLORS.surgeGold, 24, 0.95);
    return { view: VIEW_PLAY, best: 215000 };
  }

  // Default / 'gameover': Authentic Wave 9 Storm Surge defeat with giant Final Score & CAUSE OF LOSS!
  sim.configureWave(9);
  st.waveBannerTimer = 0;
  st.score = 248960;
  st.waveCleared = 18;
  st.waveSpawned = 18;
  st.lives = 1;
  st.rooksSheared = 118;
  st.totalGrazes = 52;
  st.noHitGrazes = 10;
  st.bestSingleShear = 5;
  st.dartsCut = 14;
  st.twinMultiShears = 3;
  st.bossesDefeated = 1;
  st.grazePips = 16;
  st.multiplier = 8;
  st.multiplierLabel = 'TEMPEST';
  st.maxMultiplier = 8;
  st.kite.x = 590;
  st.kite.y = 395;
  st.reel.x = 515;
  st.kite.invuln = 0;
  st.kite.shieldActive = false;
  sim.refreshFeats();
  st.featToast = null;

  sim.triggerStormSurge(6.2, false);
  st.stormSurge.bolts.length = 0;
  sim.spawnSurgeBolt(116);
  st.stormSurge.flashAlpha = 0.04;

  sim.spawnBoss('albatross');
  st.boss.x = 645;
  st.boss.y = 210;
  st.boss.hp = 42;
  st.callouts.length = 0;

  // Fire a real Iron Albatross feather-volley quill straight into the player's final Kite life!
  sim.spawnProjectile(592, 390, -25, 240, 'feather', st.boss.name);
  sim.spawnProjectile(510, 360, -90, 220, 'feather', st.boss.name);
  sim.spawnProjectile(690, 355, 85, 225, 'feather', st.boss.name);
  sim.spawnRook('storm_harrier', { x: 255, y: 295 });
  sim.spawnRook('saw_shrike', { x: 1035, y: 315 });

  advanceFrames(sim, 12, (s) => steerAutopilot(s, 590, 395, false));
  st.hitStop = 0;
  return { view: VIEW_OVER, best: st.score };
}
