// wind.js — one job: the wind. A direction and a strength that drift and
// gust, plus the one number the sails care about: how fast a heading is
// relative to the wind.

export const WIND_MIN = 4;
export const WIND_MAX = 14;

export function makeWind(rand) {
  return {
    // Direction the wind blows TOWARD, radians. 0 = east, -PI/2 = north.
    direction: rangeAngle(rand),
    strength: 8 + rand() * 3,
    gust: 0,
    gustTimer: 2 + rand() * 4,
    shiftTimer: 14 + rand() * 10,
    label: 'Trade wind',
  };
}

function rangeAngle(rand) {
  return rand() * Math.PI * 2;
}

// Advance the wind by dt seconds. Gusts swell and fade; every so often the
// wind backs or veers a little, never in a jump.
export function updateWind(wind, dt, rand) {
  wind.gustTimer -= dt;
  if (wind.gustTimer <= 0) {
    wind.gust = (rand() - 0.35) * 4;
    wind.gustTimer = 2.5 + rand() * 4;
  }
  wind.shiftTimer -= dt;
  if (wind.shiftTimer <= 0) {
    wind.direction += (rand() - 0.5) * 0.9;
    wind.strength = Math.max(WIND_MIN, Math.min(WIND_MAX, wind.strength + (rand() - 0.5) * 3));
    wind.shiftTimer = 16 + rand() * 12;
  }
}

export function windSpeed(wind) {
  return Math.max(0, wind.strength + wind.gust);
}

// 0 = dead into the wind, 1 = running dead downwind. Close-hauled is slow,
// a beam reach is brisk, a broad reach is fastest.
export function sailEfficiency(wind, heading) {
  let diff = Math.abs(angleDiff(heading, wind.direction));
  // diff: 0 = heading straight downwind, PI = straight into the wind.
  if (diff > Math.PI * 0.92) return 0.12; // in irons
  if (diff > Math.PI * 0.66) return 0.42; // close-hauled
  if (diff > Math.PI * 0.33) return 0.88; // beam reach
  return 1.0; // broad reach / run
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function windName(direction) {
  const points = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round(((direction % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8;
  return points[idx];
}

// A short arrow the HUD and the sea draw: from-tail to head, pointing where
// the wind blows toward.
export function windArrow(wind, x, y, len) {
  const dx = Math.cos(wind.direction) * len;
  const dy = Math.sin(wind.direction) * len;
  return { x1: x - dx / 2, y1: y - dy / 2, x2: x + dx / 2, y2: y + dy / 2 };
}
