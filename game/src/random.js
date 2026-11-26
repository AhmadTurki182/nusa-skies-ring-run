// Seeded random numbers for Nusa Skies: Ring Run.
// The course, islands and clouds are generated from one seed so a screenshot
// taken with ?seed=N always shows the same world. mulberry32 is small,
// deterministic and has no dependencies.
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randomInt(rng, min, max) {
  return Math.floor(randomRange(rng, min, max + 1));
}

export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function randomSign(rng) {
  return rng() < 0.5 ? -1 : 1;
}

export function clampNumber(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function lerpNumber(a, b, t) {
  return a + (b - a) * t;
}
