// The flight model and the jet itself for Nusa Skies: Ring Run.
// The aircraft state is one object: where the jet is on the course, how high
// and fast it flies, which way it points, how much throttle and fuel it has.
// updateFlight moves it from the pilot's inputs; drawJet paints the jet from
// behind, banking with the turn and pitching with the climb or descent.
import { GAME_CONFIG } from './config.js';
import { clampNumber } from './random.js';

export function createAircraft() {
  return {
    planeZ: 0, // metres along the course
    lateralX: 0, // -1 (far left) .. 1 (far right) across the course
    altitudeFt: 1400,
    speedKts: GAME_CONFIG.cruiseSpeedKts,
    headingDeg: 0,
    bankDeg: 0,
    pitchDeg: 0,
    throttle: 0.62,
    fuel: GAME_CONFIG.fuelMax,
    ringsHit: 0,
    ringsMissed: 0,
    streak: 0,
    score: 0,
    timeLeftSec: GAME_CONFIG.sortieSeconds,
    landed: false,
    crashed: false,
    crashReason: '',
    message: '',
    messageTimer: 0,
  };
}

export function updateFlight(jet, input, dt) {
  const cfg = GAME_CONFIG;
  if (jet.crashed || jet.landed) return;

  // Throttle: keys nudge it; fuel drains faster the harder the engine works.
  jet.throttle = clampNumber(jet.throttle + input.throttleInput() * cfg.throttleStepPerSec * dt, 0, 1);
  if (jet.fuel <= 0) jet.throttle = 0;
  jet.fuel = Math.max(0, jet.fuel - cfg.fuelDrainPerSec * jet.throttle * dt);

  // Speed chases the throttle: full throttle toward max, idle toward min.
  const targetSpeed = cfg.minSpeedKts + jet.throttle * (cfg.maxSpeedKts - cfg.minSpeedKts);
  jet.speedKts += (targetSpeed - jet.speedKts) * Math.min(1, dt * 0.7);

  // Bank steers: the jet rolls toward the input, the heading follows the bank,
  // and the lateral position follows the heading.
  const bankTarget = clampNumber(input.bankInput(), -1, 1) * 42;
  jet.bankDeg += (bankTarget - jet.bankDeg) * Math.min(1, dt * 3.2);
  jet.headingDeg += (jet.bankDeg / 42) * cfg.turnRateDegPerSec * dt;
  jet.headingDeg = ((jet.headingDeg + 540) % 360) - 180;
  jet.lateralX = clampNumber(jet.lateralX + (jet.bankDeg / 42) * cfg.lateralSpeed * dt, -1, 1);

  // Pitch climbs and descends; climbing bleeds a little speed, descending adds it.
  const pitchInput = clampNumber(input.pitchInput(), -1, 1);
  const pitchTarget = pitchInput * 14;
  jet.pitchDeg += (pitchTarget - jet.pitchDeg) * Math.min(1, dt * 3.0);
  if (pitchInput < 0) {
    jet.altitudeFt += cfg.climbRateFtPerSec * (-pitchInput) * dt;
    jet.speedKts -= 14 * (-pitchInput) * dt;
  } else if (pitchInput > 0) {
    jet.altitudeFt -= cfg.descendRateFtPerSec * pitchInput * dt;
    jet.speedKts += 10 * pitchInput * dt;
  }
  jet.altitudeFt = clampNumber(jet.altitudeFt, 0, cfg.maxAltitudeFt);
  jet.speedKts = clampNumber(jet.speedKts, cfg.minSpeedKts * 0.6, cfg.maxSpeedKts);

  // No fuel, no lift: the jet sinks until the pilot finds the runway or the sea.
  if (jet.fuel <= 0) jet.altitudeFt = Math.max(0, jet.altitudeFt - 120 * dt);

  // Advance along the course: knots to metres per second is roughly half.
  jet.planeZ += jet.speedKts * 0.514 * dt;
  jet.timeLeftSec = Math.max(0, jet.timeLeftSec - dt);

  if (jet.messageTimer > 0) jet.messageTimer -= dt;
}

export function showMessage(jet, text, seconds) {
  jet.message = text;
  jet.messageTimer = seconds;
}

export function addRingScore(jet, ring) {
  jet.ringsHit += 1;
  jet.streak += 1;
  const gained = GAME_CONFIG.ringScore + (jet.streak - 1) * GAME_CONFIG.streakBonusPerRing;
  jet.score += gained;
  showMessage(jet, `RING +${gained}  (streak ${jet.streak})`, 1.6);
  return gained;
}

export function addMissedRing(jet) {
  jet.ringsMissed += 1;
  jet.streak = 0;
  showMessage(jet, 'Ring missed — streak lost', 1.4);
}

// The jet, drawn from behind and slightly above: fuselage, swept wings, twin
// tail fins, canopy glint, engine nozzles with a hot glow, wingtip lights.
export function drawJet(ctx, jet, cx, cy, scale) {
  const bank = (jet.bankDeg * Math.PI) / 180;
  const pitch = (jet.pitchDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(cx, cy + pitch * 60);
  ctx.rotate(bank * 0.9);
  ctx.scale(scale, scale);

  // Engine glow first, behind the airframe.
  const glow = ctx.createRadialGradient(0, 34, 2, 0, 34, 30);
  glow.addColorStop(0, 'rgba(255,190,80,0.9)');
  glow.addColorStop(0.5, 'rgba(255,120,40,0.45)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 34, 30, 0, Math.PI * 2);
  ctx.fill();

  // Swept main wings.
  ctx.fillStyle = '#c8d4e0';
  ctx.strokeStyle = '#5d7086';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(-92, 30);
  ctx.lineTo(-84, 42);
  ctx.lineTo(-10, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 6);
  ctx.lineTo(92, 30);
  ctx.lineTo(84, 42);
  ctx.lineTo(10, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wingtip navigation lights: red port, green starboard.
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(-88, 34, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4dff88';
  ctx.beginPath();
  ctx.arc(88, 34, 4, 0, Math.PI * 2);
  ctx.fill();

  // Tail fins.
  ctx.fillStyle = '#9fb2c4';
  ctx.beginPath();
  ctx.moveTo(-12, 14);
  ctx.lineTo(-30, -14);
  ctx.lineTo(-20, -16);
  ctx.lineTo(-4, 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 14);
  ctx.lineTo(30, -14);
  ctx.lineTo(20, -16);
  ctx.lineTo(4, 12);
  ctx.closePath();
  ctx.fill();

  // Fuselage: a tapered body with a darker spine and a pale belly.
  const body = ctx.createLinearGradient(0, -46, 0, 40);
  body.addColorStop(0, '#e8eef4');
  body.addColorStop(0.55, '#b9c9d8');
  body.addColorStop(1, '#7e93a8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.quadraticCurveTo(14, -30, 15, 0);
  ctx.quadraticCurveTo(15, 26, 9, 38);
  ctx.lineTo(-9, 38);
  ctx.quadraticCurveTo(-15, 26, -15, 0);
  ctx.quadraticCurveTo(-14, -30, 0, -48);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#54687c';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Canopy: a lit teardrop with a white glint.
  ctx.fillStyle = '#2a6ea8';
  ctx.beginPath();
  ctx.ellipse(0, -24, 7, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-2, -30, 2.5, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Twin engine nozzles.
  ctx.fillStyle = '#3c4c5e';
  ctx.beginPath();
  ctx.arc(-6, 36, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6, 36, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(-6, 36, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6, 36, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
