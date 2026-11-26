// Boot and the one loop for Nusa Skies: Ring Run.
// Input is read every frame, the flight model advances in fixed 1/60 s steps,
// and the renderer paints what is there. The game moves between six screens:
// title, playing, paused, crashed, landed and time-up.
//
// ?seed=N fixes the island course. ?shot=start|play|rings|land|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { GAME_CONFIG, SHOT_PRESETS } from './config.js';
import { createSeededRandom } from './random.js';
import { buildIslandCourse } from './terrain.js';
import { buildRingCourse, updateRings } from './rings.js';
import { createAircraft, updateFlight, addRingScore, addMissedRing, showMessage } from './aircraft.js';
import { ACTION_START, ACTION_PAUSE, createFlightInput } from './input.js';
import { createFlightAudio } from './audio.js';
import {
  createFlightRenderer,
  SCREEN_TITLE,
  SCREEN_PLAYING,
  SCREEN_PAUSED,
  SCREEN_CRASHED,
  SCREEN_LANDED,
  SCREEN_TIMEUP,
} from './render.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const BEST_KEY = 'nusa-skies.best';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('stage');
const jet = createAircraft();
const course = buildIslandCourse(seed);
const rings = buildRingCourse(seed);
const renderer = createFlightRenderer(canvas);
const audio = createFlightAudio();

// Debug handle for drive-testing: read-only inspection of the live state.
window.__nusa = { jet, rings, course, screen: SCREEN_TITLE, bestScore: 0 };

function readBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

// Landing check when the wheels touch: on the strip, centred, at a sane speed.
function checkTouchdown() {
  const cfg = GAME_CONFIG;
  if (jet.altitudeFt > 0) return null;
  const nearRunway = Math.abs(jet.planeZ - cfg.runwayZ) < 320;
  const centred = Math.abs(jet.lateralX) < cfg.runwayHalfWidth;
  const speedOk = jet.speedKts >= cfg.runwayLandSpeedMinKts && jet.speedKts <= cfg.runwayLandSpeedMaxKts;
  if (nearRunway && centred && speedOk) {
    const bonus = Math.round(cfg.landingBonusBase + jet.fuel * 5 + jet.timeLeftSec * 2);
    jet.score += bonus;
    jet.landed = true;
    return { landed: true, bonus };
  }
  if (nearRunway && centred && jet.speedKts > cfg.runwayLandSpeedMaxKts) {
    return { landed: false, reason: 'Too fast for the runway — the jet ran off the end.' };
  }
  if (nearRunway && !centred) {
    return { landed: false, reason: 'Off the runway centreline — the jet hit the grass.' };
  }
  return { landed: false, reason: 'Ditched in the sea — the runway was just ahead.' };
}

function applyShotPreset(name) {
  const preset = SHOT_PRESETS[name] || SHOT_PRESETS.play;
  jet.planeZ = preset.planeZ || 0;
  jet.altitudeFt = preset.altitudeFt ?? 1400;
  jet.speedKts = preset.speedKts ?? GAME_CONFIG.cruiseSpeedKts;
  jet.score = preset.score || 0;
  jet.ringsHit = preset.ringsHit || 0;
  jet.throttle = 0.62;
  jet.fuel = 82;
  jet.timeLeftSec = 96;
  jet.headingDeg = 4;
  jet.bankDeg = name === 'rings' ? -14 : name === 'land' ? 6 : 0;
  jet.pitchDeg = name === 'land' ? 6 : 0;
  for (let i = 0; i < jet.ringsHit && i < rings.length; i += 1) rings[i].state = 'hit';
  if (preset.state === 'landed') {
    jet.landed = true;
    jet.altitudeFt = 0;
    jet.speedKts = 0;
  }
  return preset.state;
}

function runShotStaging(name) {
  const screen = applyShotPreset(name);
  const landingBonus = screen === SCREEN_LANDED ? 1240 : 0;
  let painted = 0;
  function paint() {
    renderer.draw(jet, course, rings, screen, readBestScore(), landingBonus, 12.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGameLoop() {
  const input = createFlightInput(canvas);
  let screen = SCREEN_TITLE;
  let bestScore = readBestScore();
  let landingBonus = 0;
  let lowFuelWarned = false;
  let accumulator = 0;
  let lastTime = performance.now();
  let elapsedSec = 0;

  function startSortie() {
    const freshJet = createAircraft();
    Object.assign(jet, freshJet);
    for (const ring of rings) {
      ring.state = 'ahead';
      ring.flashTimer = 0;
    }
    landingBonus = 0;
    lowFuelWarned = false;
    accumulator = 0;
    screen = SCREEN_PLAYING;
    audio.unlockAudio();
    showMessage(jet, 'Take off — thread the golden rings!', 2.2);
  }

  function endSortie(nextScreen) {
    screen = nextScreen;
    audio.updateFlightSound(0, 0, false);
    if (jet.score > bestScore) {
      bestScore = jet.score;
      saveBestScore(bestScore);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_START) {
      audio.unlockAudio();
      if (screen === SCREEN_TITLE || screen === SCREEN_CRASHED || screen === SCREEN_LANDED || screen === SCREEN_TIMEUP) {
        startSortie();
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAYING) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAYING;
    }
  }

  function stepPlaying() {
    const previousZ = jet.planeZ;
    updateFlight(jet, input, STEP);
    elapsedSec += STEP;
    audio.updateFlightSound(jet.throttle, jet.speedKts, true);

    const changedRings = updateRings(rings, jet, previousZ);
    for (const ring of changedRings) {
      if (ring.state === 'hit') {
        addRingScore(jet, ring);
        audio.playRingChime(jet.streak);
      } else {
        addMissedRing(jet);
        audio.playMissedRing();
      }
    }

    if (jet.fuel < GAME_CONFIG.fuelLowWarning && jet.fuel > 0 && !lowFuelWarned) {
      lowFuelWarned = true;
      audio.playLowFuelWarning();
      showMessage(jet, 'LOW FUEL — head for the runway!', 2.4);
    }

    const touchdown = checkTouchdown();
    if (touchdown) {
      if (touchdown.landed) {
        landingBonus = touchdown.bonus;
        audio.playLandingFanfare();
        endSortie(SCREEN_LANDED);
      } else {
        jet.crashed = true;
        jet.crashReason = touchdown.reason;
        audio.playCrash();
        endSortie(SCREEN_CRASHED);
      }
      return;
    }
    if (jet.planeZ > GAME_CONFIG.runwayZ + 700) {
      showMessage(jet, 'You flew past the runway!', 2);
      endSortie(SCREEN_TIMEUP);
      return;
    }
    if (jet.timeLeftSec <= 0) {
      endSortie(SCREEN_TIMEUP);
    }
  }

  function stepTitle() {
    // Attract mode: the jet cruises gently over the islands behind the panel.
    jet.planeZ += 60 * STEP;
    jet.altitudeFt = 1400 + Math.sin(elapsedSec * 0.4) * 60;
    jet.bankDeg = Math.sin(elapsedSec * 0.3) * 8;
    elapsedSec += STEP;
    if (jet.planeZ > GAME_CONFIG.courseLengthM) jet.planeZ = 0;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - lastTime) / 1000, MAX_FRAME);
    lastTime = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAYING)) {
      if (screen === SCREEN_TITLE) stepTitle();
      else stepPlaying();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_TITLE && screen !== SCREEN_PLAYING) accumulator = 0;
    window.__nusa.screen = screen;
    window.__nusa.bestScore = bestScore;
    renderer.draw(jet, course, rings, screen, bestScore, landingBonus, elapsedSec);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAYING) screen = SCREEN_PAUSED;
  });

  requestAnimationFrame(frame);
}

if (shotName) runShotStaging(shotName);
else runGameLoop();
