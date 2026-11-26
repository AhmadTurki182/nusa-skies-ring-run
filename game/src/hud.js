// The HUD and the full-screen panels for Nusa Skies: Ring Run.
// Every instrument is drawn on the canvas so it shows in screenshots exactly
// as the player sees it: altitude and speed as big lit digits, a compass strip
// for heading, throttle and fuel bars, score, rings and the sortie timer.
// The panels cover the title, pause, crash, landing and time-up screens.
import { GAME_CONFIG } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function litText(ctx, value, x, y, size, color, align, glow) {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = glow || color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.shadowBlur = 0;
}

function plainText(ctx, value, x, y, size, color, align) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function headingLabel(deg) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return points[index];
}

function formatHeading(deg) {
  const wrapped = ((Math.round(deg) % 360) + 360) % 360;
  return `${String(wrapped).padStart(3, '0')}° ${headingLabel(deg)}`;
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function drawBar(ctx, x, y, width, height, fraction, fillColor, label) {
  ctx.fillStyle = 'rgba(6,20,36,0.72)';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fillColor;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, fraction)), height);
  if (label) plainText(ctx, label, x + width + 10, y + height - 2, 14, '#eaf4ff', 'left');
}

export function drawFlightHud(ctx, jet, ringsTotal, width, height) {
  const cfg = GAME_CONFIG;
  // Top glass strip so the instruments read over any sky.
  ctx.fillStyle = 'rgba(5,18,34,0.55)';
  ctx.fillRect(0, 0, width, 86);

  // Altitude, left.
  plainText(ctx, 'ALTITUDE', 24, 26, 13, '#9fc6e8', 'left');
  litText(ctx, `${Math.round(jet.altitudeFt)}`, 24, 62, 34, cfg.hudGlow, 'left');
  plainText(ctx, 'FT', 132, 62, 15, '#9fc6e8', 'left');

  // Speed, next to altitude.
  plainText(ctx, 'SPEED', 210, 26, 13, '#9fc6e8', 'left');
  litText(ctx, `${Math.round(jet.speedKts)}`, 210, 62, 34, cfg.hudGlow, 'left');
  plainText(ctx, 'KTS', 300, 62, 15, '#9fc6e8', 'left');

  // Heading compass, centred.
  plainText(ctx, 'HEADING', width / 2, 26, 13, '#9fc6e8', 'center');
  litText(ctx, formatHeading(jet.headingDeg), width / 2, 62, 30, '#ffffff', 'center');
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 60, 74);
  ctx.lineTo(width / 2 + 60, 74);
  ctx.stroke();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.moveTo(width / 2, 68);
  ctx.lineTo(width / 2 - 6, 78);
  ctx.lineTo(width / 2 + 6, 78);
  ctx.closePath();
  ctx.fill();

  // Score, rings and time, right.
  plainText(ctx, 'SCORE', width - 330, 26, 13, '#9fc6e8', 'left');
  litText(ctx, `${jet.score}`, width - 330, 62, 30, '#ffffff', 'left');
  plainText(ctx, `RINGS ${jet.ringsHit}/${ringsTotal}`, width - 190, 30, 15, '#ffd76a', 'left');
  plainText(ctx, `TIME ${formatTime(jet.timeLeftSec)}`, width - 190, 56, 15, jet.timeLeftSec < 30 ? '#ff8d8d' : '#eaf4ff', 'left');
  plainText(ctx, `STREAK x${jet.streak}`, width - 190, 78, 13, '#9fc6e8', 'left');

  // Throttle and fuel bars, bottom left.
  drawBar(ctx, 24, height - 52, 220, 14, jet.throttle, '#59b7ff', `THR ${Math.round(jet.throttle * 100)}%`);
  const fuelColor = jet.fuel < cfg.fuelLowWarning ? '#ff6b5e' : '#59e391';
  drawBar(ctx, 24, height - 28, 220, 14, jet.fuel / cfg.fuelMax, fuelColor, `FUEL ${Math.round(jet.fuel)}%`);
  if (jet.fuel < cfg.fuelLowWarning && jet.fuel > 0) {
    litText(ctx, 'LOW FUEL — LAND SOON', 260, height - 30, 16, '#ff8d8d', 'left');
  }

  // Centre message (ring hit, warning, ...) on a dark pill so it reads over any sky.
  if (jet.messageTimer > 0 && jet.message) {
    ctx.font = `bold 26px ${FONT}`;
    const messageWidth = ctx.measureText(jet.message).width;
    ctx.fillStyle = 'rgba(5,18,34,0.6)';
    ctx.fillRect(width / 2 - messageWidth / 2 - 18, 118, messageWidth + 36, 44);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ffd76a';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(jet.message, width / 2, 150);
    ctx.shadowBlur = 0;
  }

  // Controls hint, bottom right, small.
  plainText(ctx, 'Arrows / WASD fly  •  Shift throttle up  •  Ctrl throttle down  •  P pause', width - 24, height - 14, 13, 'rgba(234,244,255,0.75)', 'right');
}

function drawPanel(ctx, width, height, title, lines, prompt, titleColor) {
  ctx.fillStyle = 'rgba(4,14,28,0.62)';
  ctx.fillRect(0, 0, width, height);
  const panelWidth = 640;
  const panelHeight = 150 + lines.length * 36 + 70;
  const x = (width - panelWidth) / 2;
  const y = (height - panelHeight) / 2;
  ctx.fillStyle = 'rgba(8,26,46,0.92)';
  ctx.fillRect(x, y, panelWidth, panelHeight);
  ctx.strokeStyle = 'rgba(141,255,158,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, panelWidth, panelHeight);
  litText(ctx, title, width / 2, y + 72, 46, titleColor || '#ffffff', 'center');
  lines.forEach((line, index) => {
    plainText(ctx, line, width / 2, y + 128 + index * 36, 21, '#dbe9f5', 'center');
  });
  litText(ctx, prompt, width / 2, y + panelHeight - 34, 22, '#ffd76a', 'center');
}

export function drawTitlePanel(ctx, jet, bestScore, width, height) {
  drawPanel(
    ctx,
    width,
    height,
    GAME_CONFIG.title,
    [
      'Fly the island ring run: thread all 12 golden rings,',
      'mind your fuel, and land on the runway for the bonus.',
      `Best score: ${bestScore}`,
      'Arrows / WASD to fly — Shift for throttle, Ctrl to ease off.',
      'Mouse steers too. P pauses.',
    ],
    'Press Space or click to take off',
  );
}

export function drawPausedPanel(ctx, width, height) {
  drawPanel(ctx, width, height, 'Paused', ['The islands will wait for you.'], 'Press P to keep flying', '#8ecbff');
}

export function drawCrashedPanel(ctx, jet, width, height) {
  drawPanel(
    ctx,
    width,
    height,
    'Crashed!',
    [
      jet.crashReason || 'The sea is not a runway.',
      `Score ${jet.score} — rings ${jet.ringsHit} of ${GAME_CONFIG.ringCount}.`,
    ],
    'Press Space or click to fly again',
    '#ff8d8d',
  );
}

export function drawLandedPanel(ctx, jet, landingBonus, width, height) {
  drawPanel(
    ctx,
    width,
    height,
    'Landed!',
    [
      `Runway landing complete — bonus +${landingBonus}.`,
      `Score ${jet.score} — rings ${jet.ringsHit} of ${GAME_CONFIG.ringCount}.`,
      `Fuel left ${Math.round(jet.fuel)}% — smooth flying pays.`,
    ],
    'Press Space or click to fly again',
    '#59e391',
  );
}

export function drawTimeUpPanel(ctx, jet, width, height) {
  drawPanel(
    ctx,
    width,
    height,
    'Sortie complete',
    [
      'The timer ran out over the islands.',
      `Score ${jet.score} — rings ${jet.ringsHit} of ${GAME_CONFIG.ringCount}.`,
    ],
    'Press Space or click to fly again',
    '#ffd76a',
  );
}
