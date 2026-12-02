// Game boot and fixed-timestep 60 Hz arcade loop connecting controls, simulation, audio,
// renderer, local best-score persistence, and deterministic ?shot=... capture mode.
import { createAudioEngine } from './audio.js';
import { FIXED_DT, MAX_FRAME_DT, STORAGE_BEST_KEY } from './constants.js';
import { CMD_CONFIRM, CMD_MUTE, CMD_PAUSE, CMD_RESTART, createControls } from './controls.js';
import { VIEW_OVER, VIEW_PAUSED, VIEW_PLAY, VIEW_TITLE } from './hud.js';
import { createRenderer } from './renderer.js';
import { createSeededRng } from './rng.js';
import { stageShowcaseScene } from './scenes.js';
import {
  createSimulation,
  EVENT_BOSS,
  EVENT_CREST,
  EVENT_GRAZE,
  EVENT_HIT,
  EVENT_MULTI_SHEAR,
  EVENT_OVER,
  EVENT_SHEAR,
  EVENT_SNAP,
  EVENT_SURGE,
  EVENT_WAVE,
} from './simulation.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const parsedSeed = Number.parseInt(params.get('seed') ?? '', 10);
const initialSeed = Number.isInteger(parsedSeed) ? parsedSeed : ((Date.now() ^ 0x5f3759df) >>> 0);

const canvas = document.getElementById('arcade-stage');
const announcer = document.getElementById('announcer');
const renderer = createRenderer(canvas);
const audio = createAudioEngine();

let sim = createSimulation(createSeededRng(initialSeed));

function loadBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(STORAGE_BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function storeBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_BEST_KEY, String(Math.floor(score)));
  } catch {
    // Storage disabled in private contexts.
  }
}

function announce(message) {
  if (announcer) announcer.textContent = message;
}

function runShowcaseShot(name) {
  const staged = stageShowcaseScene(name, sim);
  let frames = 0;
  function paint() {
    renderer.render(sim.state, staged.view, staged.best, false);
    frames += 1;
    if (frames < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runInteractiveGame() {
  const controls = createControls(canvas, renderer.toStagePoint);
  let view = VIEW_TITLE;
  let bestScore = loadBestScore();
  let runCounter = 0;
  let accumulator = 0;
  let lastTimestamp = performance.now();

  // Seed a lively attract-mode sky behind the title overlay.
  sim.spawnRook('iron_rook', { x: 260, y: 210 });
  sim.spawnRook('iron_rook', { x: 960, y: 260 });
  sim.spawnRook('cinder_gull', { x: 640, y: 160 });

  function launchFreshRun() {
    runCounter += 1;
    const runSeed = Number.isInteger(parsedSeed) ? (parsedSeed + runCounter - 1) : ((Date.now() + runCounter * 7919) >>> 0);
    sim = createSimulation(createSeededRng(runSeed));
    accumulator = 0;
    view = VIEW_PLAY;
    audio.unlock();
    audio.playWave();
    announce('GLASS-STRING started. Wave 1: Harbour Drift. 3 Kites.');
  }

  function finishRun() {
    view = VIEW_OVER;
    if (sim.state.score > bestScore) {
      bestScore = sim.state.score;
      storeBestScore(bestScore);
    }
    const reason = sim.state.deathCause ? sim.state.deathCause.attacker : 'the gale';
    announce(`Game over. Final score ${sim.state.score}. Lost to ${reason} on wave ${sim.state.wave}. Press R to restart.`);
  }

  function dispatchAudio(events) {
    if (events & EVENT_SNAP) audio.playSnap();
    if (events & EVENT_GRAZE) audio.playGraze(sim.state.multiplier);
    if (events & EVENT_MULTI_SHEAR) audio.playShear(true);
    else if (events & EVENT_SHEAR) audio.playShear(false);
    if (events & EVENT_CREST) audio.playCrest();
    if (events & EVENT_HIT) audio.playHit();
    if (events & EVENT_SURGE) audio.playThunder();
    if (events & EVENT_BOSS) audio.playBossHorn();
    else if (events & EVENT_WAVE) audio.playWave();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastTimestamp) / 1000, MAX_FRAME_DT);
    lastTimestamp = now;

    const inputFrame = controls.sampleFrame();
    const cmds = inputFrame.commands;

    if (cmds & CMD_MUTE) {
      const isMuted = audio.toggleMute();
      announce(isMuted ? 'Audio muted.' : 'Audio unmuted.');
    }

    // Same-frame instant restart from Play, Pause, or Game Over!
    if ((cmds & CMD_RESTART) && view !== VIEW_TITLE) {
      launchFreshRun();
    } else if ((cmds & CMD_CONFIRM) && (view === VIEW_TITLE || view === VIEW_OVER)) {
      launchFreshRun();
    } else if ((cmds & CMD_PAUSE) && view === VIEW_PLAY) {
      view = VIEW_PAUSED;
      announce('Paused.');
    } else if ((cmds & (CMD_PAUSE | CMD_CONFIRM)) && view === VIEW_PAUSED) {
      view = VIEW_PLAY;
      announce('Resumed.');
    }

    if (view === VIEW_TITLE) {
      accumulator += dt;
      while (accumulator >= FIXED_DT) {
        const attract = {
          moveX: 0,
          moveY: 0,
          pointerActive: true,
          pointerX: 640 + Math.sin(sim.state.elapsed * 0.9) * 260,
          pointerY: 340 + Math.cos(sim.state.elapsed * 1.3) * 90,
          snapPressed: false,
        };
        sim.step(FIXED_DT, attract, true);
        accumulator -= FIXED_DT;
      }
    } else if (view === VIEW_PLAY) {
      accumulator += dt;
      let snapQueued = inputFrame.snapPressed;
      while (accumulator >= FIXED_DT && view === VIEW_PLAY) {
        const stepInput = {
          moveX: inputFrame.moveX,
          moveY: inputFrame.moveY,
          pointerActive: inputFrame.pointerActive,
          pointerX: inputFrame.pointerX,
          pointerY: inputFrame.pointerY,
          snapPressed: snapQueued,
        };
        snapQueued = false;
        const events = sim.step(FIXED_DT, stepInput, false);
        dispatchAudio(events);
        if (sim.state.score > bestScore) {
          bestScore = sim.state.score;
          storeBestScore(bestScore);
        }
        if (events & EVENT_OVER) {
          finishRun();
          break;
        }
        if (events & EVENT_HIT) {
          announce(`Hit by ${sim.state.deathCause?.attacker ?? 'threat'}. ${sim.state.lives} kites left.`);
        }
        accumulator -= FIXED_DT;
      }
      // If a snap arrived on a fast sub-1/60s frame, fire it immediately on the same frame!
      if (snapQueued && view === VIEW_PLAY) {
        const events = sim.executeSnapShear();
        dispatchAudio(events);
      }
    } else {
      accumulator = 0;
    }

    renderer.render(sim.state, view, bestScore, audio.isMuted());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && view === VIEW_PLAY) {
      view = VIEW_PAUSED;
      announce('Paused.');
    }
  });

  // Read-only state snapshot for automated verification of live play.
  window.__glassStringSnapshot = () => ({
    view,
    score: sim.state.score,
    wave: sim.state.wave,
    waveTitle: sim.state.waveSpec.title,
    lives: sim.state.lives,
    multiplier: sim.state.multiplier,
    stormSurgeActive: sim.state.stormSurge.active,
    stormSurgeTimer: sim.state.stormSurge.timer,
    surgeCharge: sim.state.stormSurge.charge,
    bossActive: Boolean(sim.state.boss),
    rooksSheared: sim.state.rooksSheared,
    featsUnlocked: sim.state.featsUnlocked,
    deathCause: sim.state.deathCause,
    kiteX: sim.state.kite.x,
    kiteY: sim.state.kite.y,
    reelX: sim.state.reel.x,
    enemies: sim.state.enemies.map((e) => ({ x: e.x, y: e.y, onString: e.onString, type: e.type })),
  });

  announce('GLASS-STRING ready. Press Space or click to launch kite.');
  requestAnimationFrame(frame);
}

if (shotName) runShowcaseShot(shotName);
else runInteractiveGame();
