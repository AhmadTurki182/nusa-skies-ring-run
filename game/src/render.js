// Drawing only: the world state in, pixels out, for Nusa Skies: Ring Run.
// The 1280x720 playfield is scaled to fit the window and centred. Each frame
// paints sky, sea, clouds, islands, the runway, the rings and the jet, then
// the HUD or the panel for the screen the game is on. The whole world rolls
// a little with the jet's bank and the horizon slides with its pitch, so the
// camera feels attached to the aircraft instead of fighting it.
import { GAME_CONFIG } from './config.js';
import { clampNumber } from './random.js';
import { drawSkyAndSea, drawCloud, drawIsland, drawRunway } from './terrain.js';
import { drawRings } from './rings.js';
import { drawJet } from './aircraft.js';
import {
  drawFlightHud,
  drawTitlePanel,
  drawPausedPanel,
  drawCrashedPanel,
  drawLandedPanel,
  drawTimeUpPanel,
} from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAYING = 'playing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CRASHED = 'crashed';
export const SCREEN_LANDED = 'landed';
export const SCREEN_TIMEUP = 'timeup';

export function createFlightRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / GAME_CONFIG.canvasWidth, height / GAME_CONFIG.canvasHeight);
    view.x = (width - GAME_CONFIG.canvasWidth * view.scale) / 2;
    view.y = (height - GAME_CONFIG.canvasHeight * view.scale) / 2;
  }

  function horizonFor(jet) {
    const base = GAME_CONFIG.canvasHeight * 0.52;
    return clampNumber(base - jet.pitchDeg * 6, 180, 560);
  }

  function drawWorld(jet, course, rings, timeSec) {
    const width = GAME_CONFIG.canvasWidth;
    const height = GAME_CONFIG.canvasHeight;
    const horizonY = horizonFor(jet);

    // Roll the world a touch with the bank, around the jet's position.
    ctx.save();
    ctx.translate(width / 2, height * 0.62);
    ctx.rotate((jet.bankDeg * Math.PI) / 180 * 0.22);
    ctx.translate(-width / 2, -height * 0.62);

    drawSkyAndSea(ctx, GAME_CONFIG, width, height, horizonY, timeSec);
    for (const cloud of course.clouds) drawCloud(ctx, cloud, jet, horizonY, width, height, timeSec);
    // Far islands first so near ones overlap them.
    const sortedIslands = [...course.islands].sort((a, b) => (b.z - jet.planeZ) - (a.z - jet.planeZ));
    for (const island of sortedIslands) drawIsland(ctx, island, jet, horizonY, width, height);
    drawRunway(ctx, jet, horizonY, width, height, timeSec);
    drawRings(ctx, rings, jet, horizonY, width, height, timeSec);
    ctx.restore();

    // The jet rides fixed in the lower centre of the frame, banking with the turn.
    const jetScale = 1.05;
    drawJet(ctx, jet, width / 2, height * 0.66, jetScale);

    // Speed lines at the screen edges when the jet is really moving.
    if (jet.speedKts > 300) {
      const intensity = Math.min(0.35, (jet.speedKts - 300) / 400);
      ctx.strokeStyle = `rgba(255,255,255,${intensity})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i += 1) {
        const y = 120 + i * 62;
        const len = 30 + ((i * 37) % 50);
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(14 + len, y);
        ctx.moveTo(width - 14, y + 31);
        ctx.lineTo(width - 14 - len, y + 31);
        ctx.stroke();
      }
    }
  }

  function draw(jet, course, rings, screen, bestScore, landingBonus, timeSec) {
    const width = GAME_CONFIG.canvasWidth;
    const height = GAME_CONFIG.canvasHeight;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1e33';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawWorld(jet, course, rings, timeSec);
    if (screen === SCREEN_TITLE) {
      drawTitlePanel(ctx, jet, bestScore, width, height);
      return;
    }
    drawFlightHud(ctx, jet, rings.length, width, height);
    if (screen === SCREEN_PAUSED) drawPausedPanel(ctx, width, height);
    else if (screen === SCREEN_CRASHED) drawCrashedPanel(ctx, jet, width, height);
    else if (screen === SCREEN_LANDED) drawLandedPanel(ctx, jet, landingBonus, width, height);
    else if (screen === SCREEN_TIMEUP) drawTimeUpPanel(ctx, jet, width, height);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  return { draw, resizeCanvas };
}
