// The ring course for Nusa Skies: Ring Run.
// Twelve glowing rings hang along the course at different heights and lateral
// offsets. A ring is "flown" when the jet crosses its course position inside
// the ring's window; a hit scores and starts a streak, a miss ends it.
// Rings are drawn as glowing ellipses that grow as the jet closes in, with a
// bright centre marker so the pilot can aim through the middle.
import { GAME_CONFIG } from './config.js';
import { createSeededRandom, randomRange } from './random.js';
import { projectWorldPoint } from './terrain.js';

export function buildRingCourse(seed) {
  const rng = createSeededRandom(seed + 777);
  const rings = [];
  const spacing = (GAME_CONFIG.runwayZ - 1200) / GAME_CONFIG.ringCount;
  for (let i = 0; i < GAME_CONFIG.ringCount; i += 1) {
    // Slalom layout: consecutive rings swing to opposite sides of the course
    // and alternate low and high, so the pilot banks and climbs through the
    // course instead of flying one straight line — and no two rings in view
    // ever sit on top of each other.
    const side = i % 2 === 0 ? -1 : 1;
    const lowBand = i % 2 === 0;
    rings.push({
      index: i,
      z: 800 + i * spacing + randomRange(rng, -60, 60),
      x: side * randomRange(rng, 0.18, 0.55),
      altitudeFt: lowBand ? randomRange(rng, 800, 1500) : randomRange(rng, 1600, 2400),
      radiusFt: randomRange(rng, 200, 280),
      state: 'ahead', // ahead | hit | missed
      flashTimer: 0,
    });
  }
  return rings;
}

// Check every ring the jet just crossed and score it. Returns the rings whose
// state changed this step, so the caller can play sounds and messages.
export function updateRings(rings, jet, previousZ) {
  const changed = [];
  for (const ring of rings) {
    if (ring.state !== 'ahead') {
      if (ring.flashTimer > 0) ring.flashTimer -= 1 / 60;
      continue;
    }
    if (previousZ < ring.z && jet.planeZ >= ring.z) {
      const lateralGap = Math.abs(jet.lateralX - ring.x);
      const altitudeGap = Math.abs(jet.altitudeFt - ring.altitudeFt);
      if (lateralGap < 0.2 && altitudeGap < ring.radiusFt) {
        ring.state = 'hit';
        ring.flashTimer = 1.2;
      } else {
        ring.state = 'missed';
        ring.flashTimer = 1.2;
      }
      changed.push(ring);
    }
  }
  return changed;
}

export function drawRings(ctx, rings, jet, horizonY, width, height, timeSec) {
  for (const ring of rings) {
    const distanceM = ring.z - jet.planeZ;
    if (distanceM < -80 || distanceM > GAME_CONFIG.viewDistanceM) continue;
    const p = projectWorldPoint(distanceM, ring.x, ring.altitudeFt, jet, horizonY, width, height);
    // A ring 240 ft across is about a quarter of the course width, so its
    // screen radius follows the same projection as its position.
    const radius = Math.max(5, ring.radiusFt * p.scale * 0.8);
    if (p.y < -60 || p.y > height + 60) continue;

    let color = GAME_CONFIG.ringColor;
    if (ring.state === 'hit') color = GAME_CONFIG.ringHitColor;
    else if (ring.state === 'missed') color = GAME_CONFIG.ringMissColor;
    const pulse = 1 + Math.sin(timeSec * 5 + ring.index) * 0.06;
    const glowRadius = radius * 1.3 * pulse;

    const glow = ctx.createRadialGradient(p.x, p.y, radius * 0.4, p.x, p.y, glowRadius);
    glow.addColorStop(0, color + '2e');
    glow.addColorStop(1, color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.62);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, radius * 0.09);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Centre marker: a small diamond the pilot aims at.
    ctx.fillStyle = color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    const marker = Math.max(3, radius * 0.1);
    ctx.fillRect(-marker, -marker, marker * 2, marker * 2);
    ctx.restore();

    if (ring.state === 'ahead' && distanceM < 1200) {
      ctx.font = `bold ${Math.max(12, Math.min(20, Math.round(radius * 0.22)))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(`RING ${ring.index + 1}`, p.x, p.y - radius - 10);
    }
  }
}

export function ringsRemaining(rings) {
  return rings.filter((ring) => ring.state === 'ahead').length;
}
