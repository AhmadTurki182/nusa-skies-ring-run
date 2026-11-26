// The world of Nusa Skies: Ring Run — an island chain over a tropical sea.
// One seed builds the whole course: scattered islands with sand rims and palm
// dots, drifting clouds, and a runway island at the end of the course.
// The projection is a simple chase-view perspective: things ahead shrink and
// sink toward the horizon as their distance grows, and rise off the ground
// with their height above the sea.
import { GAME_CONFIG } from './config.js';
import { createSeededRandom, randomRange, clampNumber, lerpNumber } from './random.js';

export function buildIslandCourse(seed) {
  const rng = createSeededRandom(seed);
  const islands = [];
  const islandCount = 16;
  for (let i = 0; i < islandCount; i += 1) {
    const z = 500 + (i / islandCount) * (GAME_CONFIG.courseLengthM - 900) + randomRange(rng, -180, 180);
    islands.push({
      z,
      x: randomRange(rng, -0.95, 0.95),
      sizeM: randomRange(rng, 220, 620),
      bumps: [
        randomRange(rng, 0.7, 1.3),
        randomRange(rng, 0.7, 1.3),
        randomRange(rng, 0.7, 1.3),
        randomRange(rng, 0.7, 1.3),
        randomRange(rng, 0.7, 1.3),
        randomRange(rng, 0.7, 1.3),
      ],
      palms: Math.floor(randomRange(rng, 3, 9)),
      palmSeed: randomRange(rng, 0, 100),
    });
  }
  const clouds = [];
  for (let i = 0; i < 22; i += 1) {
    clouds.push({
      z: randomRange(rng, 0, GAME_CONFIG.courseLengthM),
      x: randomRange(rng, -1.4, 1.4),
      heightFt: randomRange(rng, 1800, 3000),
      size: randomRange(rng, 60, 190),
      drift: randomRange(rng, 0.5, 1.5),
    });
  }
  return { islands, clouds };
}

// Project a world point into screen space. distanceM is how far ahead of the
// jet it is, lateralX is across the course (-1..1), heightFt above the sea.
// Returns screen x/y and a perspective scale (1 near, ~0 far).
export function projectWorldPoint(distanceM, lateralX, heightFt, jet, horizonY, width, height) {
  const focal = 900;
  const persp = focal / (focal + Math.max(0, distanceM));
  const cx = width / 2;
  const screenX = cx + (lateralX - jet.lateralX) * persp * width * 0.62;
  // Ground points sink below the horizon by altitude/distance; height lifts
  // them back toward (and above) the horizon line.
  const groundDrop = (height - horizonY) * clampNumber((jet.altitudeFt / Math.max(60, distanceM)) * 1.15, 0, 1.35);
  const screenY = horizonY + groundDrop * (1 - heightFt / Math.max(1, jet.altitudeFt + 400));
  return { x: screenX, y: screenY, scale: persp };
}

export function drawSkyAndSea(ctx, cfg, width, height, horizonY, timeSec) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, cfg.skyTop);
  sky.addColorStop(0.62, cfg.skyMid);
  sky.addColorStop(1, cfg.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 1);

  // Low sun with a warm halo, sitting just above the horizon.
  const sunX = width * 0.76;
  const sunY = horizonY - 66;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  halo.addColorStop(0, 'rgba(255,236,180,0.95)');
  halo.addColorStop(0.35, 'rgba(255,200,110,0.5)');
  halo.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // Sea: deep blue at the horizon warming toward the viewer, with drifting
  // wave streaks that show the speed.
  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, cfg.seaShallow);
  sea.addColorStop(1, cfg.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, width, height - horizonY);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  const streakCount = 26;
  for (let i = 0; i < streakCount; i += 1) {
    const row = (i * 97 + timeSec * (30 + i * 4)) % (height - horizonY);
    const y = horizonY + 14 + row;
    const x = ((i * 211) % width + timeSec * 12) % width;
    const len = 26 + (i % 5) * 14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
}

export function drawCloud(ctx, cloud, jet, horizonY, width, height, timeSec) {
  const distanceM = cloud.z - jet.planeZ + timeSec * cloud.drift * 4;
  if (distanceM < -100 || distanceM > GAME_CONFIG.viewDistanceM) return;
  const p = projectWorldPoint(distanceM, cloud.x, cloud.heightFt, jet, horizonY, width, height);
  if (p.y > horizonY + 40 || p.y < -80) return;
  const r = Math.max(6, cloud.size * p.scale * 0.9);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(p.x - r * 0.55, p.y + r * 0.12, r * 0.62, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(p.x + r * 0.55, p.y + r * 0.1, r * 0.66, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,225,240,0.5)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.18, r * 0.9, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawIsland(ctx, island, jet, horizonY, width, height) {
  const distanceM = island.z - jet.planeZ;
  if (distanceM < -260 || distanceM > GAME_CONFIG.viewDistanceM) return;
  const p = projectWorldPoint(distanceM, island.x, 0, jet, horizonY, width, height);
  const radius = Math.max(4, island.sizeM * p.scale * 0.42);
  if (p.y < horizonY - 4 || p.y > height + radius) return;

  // Sand rim, then the green body with lumpy edges.
  ctx.fillStyle = GAME_CONFIG.sandColor;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, radius * 1.12, radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GAME_CONFIG.islandGreen;
  ctx.beginPath();
  for (let i = 0; i <= 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    const bump = island.bumps[i % island.bumps.length];
    const px = p.x + Math.cos(angle) * radius * bump;
    const py = p.y + Math.sin(angle) * radius * 0.3 * bump;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // A darker hill in the middle, and a few palm dots.
  ctx.fillStyle = GAME_CONFIG.islandDark;
  ctx.beginPath();
  ctx.ellipse(p.x - radius * 0.12, p.y - radius * 0.06, radius * 0.42, radius * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d4d28';
  for (let i = 0; i < island.palms; i += 1) {
    const px = p.x + Math.sin(island.palmSeed + i * 2.4) * radius * 0.7;
    const py = p.y + Math.cos(island.palmSeed + i * 1.7) * radius * 0.18;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, radius * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
}

// The runway island: a grey strip lying flat on its own island at the end of
// the course, with white centre dashes, a threshold bar and a windsock.
// Both ends of the strip are projected onto the ground, so the strip recedes
// toward the horizon instead of climbing into the sky.
export function drawRunway(ctx, jet, horizonY, width, height, timeSec) {
  const cfg = GAME_CONFIG;
  const runwayLengthM = 650;
  const nearDistanceM = cfg.runwayZ - jet.planeZ;
  if (nearDistanceM < -300 || nearDistanceM > cfg.viewDistanceM) return;
  const near = projectWorldPoint(nearDistanceM, 0, 0, jet, horizonY, width, height);
  const far = projectWorldPoint(nearDistanceM + runwayLengthM, 0, 0, jet, horizonY, width, height);
  const nearHalfWidth = Math.max(4, 130 * near.scale);
  const farHalfWidth = Math.max(2, 130 * far.scale);
  if (near.y < horizonY - 10 || far.y > height + 20) return;

  // Sand island under the strip.
  ctx.fillStyle = cfg.sandColor;
  ctx.beginPath();
  ctx.ellipse(near.x, near.y + nearHalfWidth * 0.35, nearHalfWidth * 2.6, nearHalfWidth * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  // The strip itself: a trapezoid from the wide near end to the narrow far end.
  ctx.fillStyle = '#3d4652';
  ctx.beginPath();
  ctx.moveTo(near.x - nearHalfWidth, near.y);
  ctx.lineTo(far.x - farHalfWidth, far.y);
  ctx.lineTo(far.x + farHalfWidth, far.y);
  ctx.lineTo(near.x + nearHalfWidth, near.y);
  ctx.closePath();
  ctx.fill();

  // Centre dashes marching down the strip, shrinking with distance.
  ctx.fillStyle = '#f5f5f5';
  const dashes = 6;
  for (let i = 0; i < dashes; i += 1) {
    const t0 = i / dashes;
    const t1 = (i + 0.45) / dashes;
    const x0 = lerpNumber(near.x, far.x, t0);
    const y0 = lerpNumber(near.y, far.y, t0);
    const x1 = lerpNumber(near.x, far.x, t1);
    const y1 = lerpNumber(near.y, far.y, t1);
    const w0 = lerpNumber(nearHalfWidth * 0.12, farHalfWidth * 0.12, t0);
    const w1 = lerpNumber(nearHalfWidth * 0.12, farHalfWidth * 0.12, t1);
    ctx.beginPath();
    ctx.moveTo(x0 - w0, y0);
    ctx.lineTo(x1 - w1, y1);
    ctx.lineTo(x1 + w1, y1);
    ctx.lineTo(x0 + w0, y0);
    ctx.closePath();
    ctx.fill();
  }
  // Threshold bar at the near end.
  ctx.fillRect(near.x - nearHalfWidth * 0.7, near.y - 5, nearHalfWidth * 1.4, 5);

  // Windsock on a pole beside the strip, fluttering with time.
  const sockT = 0.4;
  const sockX = lerpNumber(near.x, far.x, sockT) + lerpNumber(nearHalfWidth, farHalfWidth, sockT) * 1.6;
  const sockBaseY = lerpNumber(near.y, far.y, sockT);
  const sockHeight = Math.max(10, lerpNumber(nearHalfWidth, farHalfWidth, sockT) * 1.6);
  const sockTopY = sockBaseY - sockHeight;
  ctx.strokeStyle = '#222';
  ctx.lineWidth = Math.max(1, 2 * near.scale + 0.5);
  ctx.beginPath();
  ctx.moveTo(sockX, sockBaseY);
  ctx.lineTo(sockX, sockTopY);
  ctx.stroke();
  const wave = Math.sin(timeSec * 4) * 2;
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.moveTo(sockX, sockTopY);
  ctx.lineTo(sockX + 22 * near.scale + 6, sockTopY + 3 + wave);
  ctx.lineTo(sockX, sockTopY + 7);
  ctx.closePath();
  ctx.fill();
}
