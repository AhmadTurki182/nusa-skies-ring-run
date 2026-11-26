// Nusa Skies: Ring Run — tuning constants for the whole game.
// One place for every number a designer would want to tweak: flight model,
// course layout, scoring, timers and the look of the sky and sea.
export const GAME_CONFIG = {
  title: 'Nusa Skies: Ring Run',
  canvasWidth: 1280,
  canvasHeight: 720,

  // Flight model
  minSpeedKts: 120,
  maxSpeedKts: 420,
  cruiseSpeedKts: 240,
  maxAltitudeFt: 3200,
  climbRateFtPerSec: 260,
  descendRateFtPerSec: 340,
  turnRateDegPerSec: 26,
  lateralSpeed: 0.55, // course-width units per second at full bank

  // Throttle and fuel
  throttleStepPerSec: 0.6,
  fuelMax: 100,
  fuelDrainPerSec: 0.55, // at full throttle; scaled by throttle
  fuelLowWarning: 25,

  // Course (metres along the course; lateral x is -1..1 across the course)
  courseLengthM: 9000,
  viewDistanceM: 6000,
  ringCount: 12,
  ringScore: 250,
  streakBonusPerRing: 50,
  landingBonusBase: 500,

  // Timer
  sortieSeconds: 150,

  // Runway island at the end of the course
  runwayZ: 8800,
  runwayHalfWidth: 0.12,
  runwayLandSpeedMinKts: 130,
  runwayLandSpeedMaxKts: 330,

  // Look
  skyTop: '#1c4e80',
  skyMid: '#7fb2d9',
  skyHorizon: '#ffd9a0',
  seaDeep: '#0d4a6b',
  seaShallow: '#2e8fb0',
  sandColor: '#e8d5a3',
  islandGreen: '#3f8f4f',
  islandDark: '#2c6b38',
  ringColor: '#ffcf3d',
  ringHitColor: '#59e391',
  ringMissColor: '#ff5d5d',
  hudGlow: '#8dff9e',
  hudAmber: '#ffc857',
};

export const SHOT_PRESETS = {
  start: { state: 'title' },
  play: { state: 'playing', planeZ: 3000, altitudeFt: 1250, speedKts: 260, ringsHit: 2, score: 500 },
  rings: { state: 'playing', planeZ: 4150, altitudeFt: 1450, speedKts: 280, ringsHit: 4, score: 1150 },
  land: { state: 'playing', planeZ: 8550, altitudeFt: 120, speedKts: 210, ringsHit: 9, score: 2750 },
  end: { state: 'landed', planeZ: 8800, altitudeFt: 0, speedKts: 0, ringsHit: 11, score: 3400 },
};
