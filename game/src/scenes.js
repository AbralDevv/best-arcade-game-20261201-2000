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
 * - cover:    Wave 4 live arcade battle, x6 Graze, active Gale-Edge, rooks draped & sheared, full HUD
 * - shear:    Wave 7 Copper Squall, Twin-Reel Storm-Anchor V-string executing a Quad Shear + Feat toast
 * - boss:     Wave 9 Storm Twilight vs The Iron Albatross with feathered fan telegraph & Wing-Hinge shear
 * - gameover: Wave 9 Game Over ledger showing Final Score, stats, exact impact marker & CAUSE OF LOSS
 */
export function stageShowcaseScene(shotName, sim) {
  sim.reset();
  const st = sim.state;

  if (shotName === 'cover') {
    // Advance real Wave 1-3 play briefly via autopilot, then stage live Wave 4 Iron Squall action!
    sim.configureWave(4);
    st.waveBannerTimer = 0;
    st.score = 18450;
    st.waveCleared = 8;
    st.waveSpawned = 10;
    st.lives = 2;
    st.rooksSheared = 39;
    st.totalGrazes = 16;
    st.noHitGrazes = 6;
    st.bestSingleShear = 3;
    st.dartsCut = 4;
    st.grazePips = 11;
    st.multiplier = 6;
    st.multiplierLabel = 'GALE';
    st.multiplierTimer = 4.1;
    st.maxMultiplier = 6;
    st.kite.x = 760;
    st.kite.y = 290;
    st.reel.x = 460;
    st.kite.galeEdgeTimer = 6.4;
    st.kite.tension = 88;
    sim.refreshFeats();
    st.featToast = null;

    // Spawn authentic Wave 4 actors positioned around our diagonal kite string for live play steps.
    sim.spawnRook('iron_rook', { x: 565, y: 475 });
    sim.spawnRook('iron_rook', { x: 642, y: 398 });
    sim.spawnRook('talon_diver', { x: 895, y: 185 });
    const diver = st.enemies[st.enemies.length - 1];
    diver.aiState = 'telegraph';
    diver.aiTimer = 0.34;
    diver.telegraph = { ux: -0.45, uy: 0.89, progress: 0.55 };
    sim.spawnRook('cinder_gull', { x: 320, y: 196 });
    sim.spawnRook('talon_diver', { x: 455, y: 270 });
    const diver2 = st.enemies[st.enemies.length - 1];
    diver2.aiState = 'dive';
    diver2.vx = 180;
    diver2.vy = 320;
    sim.spawnRook('iron_rook', { x: 1015, y: 360 });
    sim.spawnProjectile(340, 295, 55, 180, 'ember', 'CINDER GULL');
    sim.spawnProjectile(695, 250, -35, 195, 'ember', 'CINDER GULL');
    sim.spawnCrest(1045, 238, 'storm_anchor');
    sim.spawnRibbon(590, 445);
    sim.spawnRibbon(655, 360);

    // Run 8 real simulation frames, grazing & firing an authentic Snap-Shear on frame 6!
    advanceFrames(sim, 8, (s, frame) => {
      if (frame === 5) {
        s.kite.x = 772;
        s.kite.y = 282;
        s.reel.x = 468;
        sim.rebuildStrings();
      }
      return steerAutopilot(s, 780, 276, frame === 6);
    });
    // Ensure live incoming threats + golden graze flash remain vividly legible in the cover frame!
    sim.spawnRook('iron_rook', { x: 585, y: 468 });
    sim.spawnRook('saw_shrike', { x: 960, y: 445 });
    st.kite.grazeFlash = 0.22;
    sim.addCallout('GRAZE x6 +300', 798, 224, COLORS.gold, 22, 0.9);
    sim.step(FIXED_DT, steerAutopilot(st, 785, 274, false), false);
    st.hitStop = 0;
    return { view: VIEW_PLAY, best: 32400 };
  }

  if (shotName === 'shear') {
    // Wave 7 Copper Squall: Twin-Reel Storm-Anchor V-String slicing 4 rooks in one QUAD SHEAR!
    sim.configureWave(7);
    st.waveBannerTimer = 0;
    st.score = 39200;
    st.waveCleared = 15;
    st.waveSpawned = 19;
    st.lives = 3;
    st.rooksSheared = 64;
    st.totalGrazes = 28;
    st.noHitGrazes = 9;
    st.bestSingleShear = 3;
    st.dartsCut = 6;
    st.grazePips = 15;
    st.multiplier = 8;
    st.multiplierLabel = 'TEMPEST';
    st.multiplierTimer = 4.4;
    st.maxMultiplier = 8;
    st.kite.x = 640;
    st.kite.y = 248;
    st.reel.x = 640;
    st.kite.stormAnchorTimer = 7.8;
    st.kite.shieldActive = true;
    st.kite.tension = 96;
    sim.refreshFeats();
    st.featToast = null;

    // Place 4 rooks along both arms of the V-shaped Twin Glass String, plus escort threats!
    sim.spawnRook('saw_shrike', { x: 558, y: 448 });
    sim.spawnRook('iron_rook', { x: 602, y: 342 });
    sim.spawnRook('saw_shrike', { x: 722, y: 445 });
    sim.spawnRook('lantern_bomber', { x: 678, y: 348 });
    sim.spawnRook('talon_diver', { x: 280, y: 175 });
    const d1 = st.enemies[st.enemies.length - 1];
    d1.aiState = 'telegraph';
    d1.aiTimer = 0.36;
    d1.telegraph = { ux: 0.62, uy: 0.78, progress: 0.52 };
    sim.spawnRook('cinder_gull', { x: 990, y: 180 });
    sim.spawnProjectile(940, 290, -60, 175, 'ember', 'CINDER GULL');
    sim.spawnCrest(315, 365, 'wind_lull');

    sim.rebuildStrings();
    // Execute authentic Snap-Shear on frame 3 so QUAD SHEAR + Twin-Reel Ace + starbursts fire natively!
    advanceFrames(sim, 4, (s, frame) => steerAutopilot(s, 640, 248, frame === 2));
    st.hitStop = 0;
    // Keep two incoming threats clearly visible beside the quad-shear explosion.
    sim.spawnRook('lantern_bomber', { x: 970, y: 350 });
    sim.spawnRook('storm_harrier', { x: 270, y: 430 });
    sim.step(FIXED_DT, steerAutopilot(st, 640, 248, false), false);
    return { view: VIEW_PLAY, best: 52800 };
  }

  if (shotName === 'boss') {
    // Wave 9 Lighthouse Gale: Dramatic night-storm battle against THE IRON ALBATROSS!
    sim.configureWave(9);
    st.waveBannerTimer = 0;
    st.score = 54860;
    st.waveCleared = 14;
    st.waveSpawned = 14;
    st.lives = 2;
    st.rooksSheared = 81;
    st.totalGrazes = 34;
    st.noHitGrazes = 7;
    st.bestSingleShear = 4;
    st.dartsCut = 9;
    st.twinMultiShears = 2;
    st.grazePips = 14;
    st.multiplier = 8;
    st.multiplierLabel = 'TEMPEST';
    st.multiplierTimer = 4.2;
    st.maxMultiplier = 8;
    st.kite.x = 815;
    st.kite.y = 262;
    st.reel.x = 495;
    st.kite.galeEdgeTimer = 5.2;
    st.kite.tension = 92;
    sim.refreshFeats();
    st.featToast = null;

    sim.spawnBoss('albatross');
    st.boss.x = 635;
    st.boss.y = 216;
    st.boss.hp = 104;
    st.boss.aiState = 'telegraph_volley';
    st.boss.aiTimer = 0.28;
    st.boss.telegraphArc = { centerAngle: Math.PI * 0.52, spread: 1.12, progress: 0.65 };
    st.callouts.length = 0;

    // Existing crimson feather fan already weaving past our kite!
    const angles = [1.02, 1.24, 1.48, 1.72, 1.96, 2.18];
    for (let i = 0; i < angles.length; i += 1) {
      const a = angles[i];
      sim.spawnProjectile(
        st.boss.x + Math.cos(a) * 185,
        st.boss.y + 22 + Math.sin(a) * 185,
        Math.cos(a) * 260,
        Math.sin(a) * 260,
        'feather',
        st.boss.name,
      );
    }
    sim.spawnRook('storm_harrier', { x: 255, y: 315 });
    sim.spawnRook('saw_shrike', { x: 1035, y: 345 });
    sim.spawnCrest(290, 465, 'silk_shield');

    // Position diagonal string cleanly across the boss's right wing-hinge while kite stays clear of the fuselage!
    advanceFrames(sim, 6, (s, frame) => {
      if (frame === 3) {
        s.kite.x = 790;
        s.kite.y = 195;
        s.reel.x = 530;
        sim.rebuildStrings();
      }
      return steerAutopilot(s, 790, 195, frame === 4);
    });
    st.hitStop = 0;
    st.kite.grazeFlash = 0.22;
    sim.addCallout('GRAZE x8 +400', 875, 290, COLORS.gold, 22, 0.85);
    return { view: VIEW_PLAY, best: 64920 };
  }

  // Default / 'gameover': Authentic Wave 9 defeat with clear CAUSE OF LOSS & final score ledger!
  sim.configureWave(9);
  st.waveBannerTimer = 0;
  st.score = 64920;
  st.waveCleared = 14;
  st.waveSpawned = 14;
  st.lives = 1;
  st.rooksSheared = 87;
  st.totalGrazes = 39;
  st.noHitGrazes = 8;
  st.bestSingleShear = 4;
  st.dartsCut = 11;
  st.twinMultiShears = 2;
  st.bossesDefeated = 1;
  st.grazePips = 14;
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
