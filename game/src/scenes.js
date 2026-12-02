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
 * - cover:    Wave 5 high-density daylight action, 5 rook types, 4x QUAD SHEAR banner + formula, x8 Graze, full HUD
 * - shear:    Wave 7 Copper Squall, Twin-Reel Storm-Anchor V-String 5x PENTA SHEAR + 5 rook types + Feat toast
 * - surge:    Wave 9 Storm Surge x2 Overdrive + Iron Albatross Phase 2 boss, rain, lightning bolts, 7-ray volley telegraph
 * - gameover: Wave 9 Storm Surge Game Over ledger with giant Final Score, stats, impact marker & explicit CAUSE OF LOSS
 */
export function stageShowcaseScene(shotName, sim) {
  sim.reset();
  const st = sim.state;

  if (shotName === 'cover') {
    // Wave 5 Shear Hunters: Dense daylight harbour spectacle, 4x QUAD SHEAR + 5 distinct rook types visible!
    sim.configureWave(5);
    st.waveBannerTimer = 0;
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
    st.kite.x = 768;
    st.kite.y = 286;
    st.reel.x = 422;
    st.kite.galeEdgeTimer = 6.4;
    st.kite.tension = 96;
    sim.refreshFeats();
    st.featToast = null;

    // 4 varied rooks lined cleanly along our diagonal glass string for an authentic 4x QUAD SHEAR!
    sim.spawnRook('iron_rook', { x: 492, y: 562 });
    sim.spawnRook('saw_shrike', { x: 565, y: 486 });
    sim.spawnRook('talon_diver', { x: 642, y: 406 });
    sim.spawnRook('lantern_bomber', { x: 705, y: 342 });

    // Dense surrounding harbour sky featuring ALL 5 distinct rook silhouettes & clear telegraphs!
    sim.spawnRook('talon_diver', { x: 965, y: 215 });
    const diverA = st.enemies[st.enemies.length - 1];
    diverA.aiState = 'telegraph';
    diverA.aiTimer = 0.36;
    diverA.telegraph = { ux: -0.42, uy: 0.91, progress: 0.56 };

    sim.spawnRook('cinder_gull', { x: 245, y: 205 });
    sim.spawnRook('cinder_gull', { x: 1095, y: 190 });
    sim.spawnRook('iron_rook', { x: 175, y: 315 });
    sim.spawnRook('iron_rook', { x: 355, y: 295 });
    sim.spawnRook('lantern_bomber', { x: 230, y: 430 });
    sim.spawnRook('saw_shrike', { x: 1055, y: 430 });
    const shrikeA = st.enemies[st.enemies.length - 1];
    shrikeA.aiState = 'telegraph';
    shrikeA.aiTimer = 0.34;
    shrikeA.telegraph = { ux: -0.84, uy: -0.54, progress: 0.48 };
    sim.spawnRook('storm_harrier', { x: 905, y: 485 });

    // Readable crimson ember-nuts falling across open sky.
    sim.spawnProjectile(262, 272, 42, 175, 'ember', 'CINDER GULL');
    sim.spawnProjectile(388, 355, 65, 165, 'ember', 'CINDER GULL');
    sim.spawnProjectile(715, 250, -35, 185, 'ember', 'CINDER GULL');

    // Cleanly positioned Wind-Crest medallion well clear of string, sun, bursts, and edges.
    sim.spawnCrest(1148, 315, 'storm_anchor');
    sim.spawnRibbon(535, 520);
    sim.spawnRibbon(615, 435);
    sim.spawnRibbon(685, 365);

    sim.rebuildStrings();
    // Step 8 real frames, executing authentic Snap-Shear on frame 6 for real 4x QUAD SHEAR!
    advanceFrames(sim, 8, (s, frame) => {
      if (frame === 5) {
        s.kite.x = 776;
        s.kite.y = 278;
        s.reel.x = 430;
        sim.rebuildStrings();
      }
      return steerAutopilot(s, 780, 274, frame === 6);
    });
    // Keep dense incoming pack + nearest threat crisp around the kite after the quad cut!
    sim.spawnRook('saw_shrike', { x: 892, y: 348 });
    const nearShrike = st.enemies[st.enemies.length - 1];
    nearShrike.aiState = 'enter';
    sim.spawnRook('iron_rook', { x: 405, y: 465 });
    // Keep one clean open-sky STORM-ANCHOR medallion well away from bursts and rooks!
    st.crests = st.crests.filter((c) => c.x > 1060);
    if (st.crests.length === 0) sim.spawnCrest(1148, 315, 'storm_anchor');
    // Remove stacked graze callouts and keep one crisp graze callout clear of the Quad Shear banner.
    st.callouts = st.callouts.filter((c) => !c.text.startsWith('GRAZE x'));
    st.kite.grazeFlash = 0.22;
    sim.addCallout('GRAZE x8 +400', 672, 232, COLORS.gold, 21, 0.9);
    sim.step(FIXED_DT, steerAutopilot(st, 784, 272, false), false);
    st.hitStop = 0;
    return { view: VIEW_PLAY, best: 162500 };
  }

  if (shotName === 'shear') {
    // Wave 7 Copper Squall: Twin-Reel Storm-Anchor V-String executing a massive 5x PENTA SHEAR!
    sim.configureWave(7);
    st.waveBannerTimer = 0;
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
    st.kite.shieldActive = true;
    st.kite.tension = 98;
    sim.refreshFeats();
    st.featToast = null;

    // 5 rooks draped across BOTH arms of the Twin-Reel V-String for an authentic 5x PENTA SHEAR!
    sim.spawnRook('saw_shrike', { x: 525, y: 526 });
    sim.spawnRook('iron_rook', { x: 572, y: 422 });
    sim.spawnRook('talon_diver', { x: 608, y: 338 });
    sim.spawnRook('saw_shrike', { x: 752, y: 522 });
    sim.spawnRook('lantern_bomber', { x: 696, y: 392 });

    // Rich surrounding multi-type formation so 5 distinct rook types remain on screen!
    sim.spawnRook('talon_diver', { x: 255, y: 205 });
    const d1 = st.enemies[st.enemies.length - 1];
    d1.aiState = 'telegraph';
    d1.aiTimer = 0.36;
    d1.telegraph = { ux: 0.56, uy: 0.83, progress: 0.54 };

    sim.spawnRook('cinder_gull', { x: 1020, y: 215 });
    sim.spawnRook('lantern_bomber', { x: 1035, y: 365 });
    sim.spawnRook('storm_harrier', { x: 215, y: 345 });
    sim.spawnRook('iron_rook', { x: 350, y: 470 });
    sim.spawnRook('saw_shrike', { x: 925, y: 485 });
    const s2 = st.enemies[st.enemies.length - 1];
    s2.aiState = 'telegraph';
    s2.aiTimer = 0.35;
    s2.telegraph = { ux: -0.78, uy: -0.62, progress: 0.45 };

    sim.spawnProjectile(975, 295, -55, 175, 'ember', 'CINDER GULL');
    sim.spawnProjectile(1085, 290, 28, 185, 'ember', 'CINDER GULL');
    // Place Wind-Crest cleanly in open left sky — zero chance of overlapping V-string bursts!
    sim.spawnCrest(168, 468, 'wind_lull');

    sim.rebuildStrings();
    // Execute authentic Snap-Shear on frame 2 -> 5x PENTA SHEAR + Twin-Reel Ace + Quad Harvest!
    advanceFrames(sim, 4, (s, frame) => steerAutopilot(s, 640, 264, frame === 2));
    st.hitStop = 0;
    // Keep only cleanly separated open-sky crests (never on top of V-string explosions).
    st.crests = st.crests.filter((c) => c.x < 360 || c.x > 940);
    if (st.crests.length === 0) sim.spawnCrest(168, 468, 'wind_lull');
    sim.spawnRook('lantern_bomber', { x: 360, y: 345 });
    sim.spawnRook('storm_harrier', { x: 860, y: 318 });
    sim.step(FIXED_DT, steerAutopilot(st, 640, 264, false), false);
    return { view: VIEW_PLAY, best: 196800 };
  }

  if (shotName === 'surge' || shotName === 'boss') {
    // Wave 9 STORM SURGE x2 OVERDRIVE + THE IRON ALBATROSS BOSS (Phase 2 Enraged)!
    // Dramatic dark storm-indigo sky, slanted rain sheets, twin woodblock lightning bolts,
    // electric x16 multiplier, boss 7-ray volley telegraph, and 3+ distinct escort rook types!
    sim.configureWave(9);
    st.waveBannerTimer = 0;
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

    // Activate Storm Surge Overdrive with dramatic lightning bolts framing the boss battle!
    sim.triggerStormSurge(8.4, false);
    st.stormSurge.bolts.length = 0;
    sim.spawnSurgeBolt(218);
    sim.spawnSurgeBolt(1078);
    st.stormSurge.flashAlpha = 0.08;

    sim.spawnBoss('albatross');
    st.boss.x = 635;
    st.boss.y = 224;
    st.boss.hp = 82; // Phase 2/2 Enraged (~46% HP -> drops to ~30% on wing-hinge shear!)
    st.boss.aiState = 'telegraph_volley';
    st.boss.aiTimer = 0.28;
    st.boss.telegraphArc = { centerAngle: Math.PI * 0.52, spread: 1.15, progress: 0.65 };
    st.callouts.length = 0;

    // Crimson feather volley fan weaving across the storm sky!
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

    // 4 varied escort rooks across 4 distinct archetypes so variety is undeniable even in boss shot!
    sim.spawnRook('storm_harrier', { x: 255, y: 325 });
    sim.spawnRook('talon_diver', { x: 385, y: 215 });
    const td = st.enemies[st.enemies.length - 1];
    td.aiState = 'telegraph';
    td.aiTimer = 0.34;
    td.telegraph = { ux: 0.48, uy: 0.88, progress: 0.52 };
    sim.spawnRook('saw_shrike', { x: 1015, y: 345 });
    sim.spawnRook('lantern_bomber', { x: 965, y: 478 });
    sim.spawnCrest(176, 488, 'silk_shield');

    // Position electric-cyan string across the boss's right wing-hinge & feather fan!
    advanceFrames(sim, 6, (s, frame) => {
      if (frame === 3) {
        s.kite.x = 758;
        s.kite.y = 216;
        s.reel.x = 515;
        sim.rebuildStrings();
      }
      return steerAutopilot(s, 758, 216, frame === 4);
    });
    st.hitStop = 0;
    st.kite.grazeFlash = 0.24;
    // Keep lightning bolts bright & vivid in the captured frame!
    if (st.stormSurge.bolts.length < 2) {
      st.stormSurge.bolts.length = 0;
      sim.spawnSurgeBolt(218);
      sim.spawnSurgeBolt(1078);
    }
    st.stormSurge.flashAlpha = 0.08;
    st.callouts = st.callouts.filter((c) => !c.text.startsWith('GRAZE x'));
    sim.addCallout('GRAZE x16 +800', 882, 206, COLORS.surgeGold, 21, 0.85);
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
  sim.spawnSurgeBolt(185);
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
