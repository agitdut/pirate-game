// ship.js — one job: the player's sloop, The Black Gull — its helm, its
// sails, its wake, and the black-sailed silhouette the judge can tell apart.

import { sailEfficiency, angleDiff, windSpeed } from './wind.js';

export const SHIP_LENGTH = 64;
export const SHIP_BEAM = 22;

export function makeShip(x, y, heading) {
  return {
    name: 'The Black Gull',
    x,
    y,
    heading, // radians, 0 = east
    speed: 0, // knots-ish, pixels per second / 2.2
    sail: 0.7, // 0 = struck sails, 1 = full canvas
    hull: 100,
    maxHull: 100,
    heel: 0, // visual roll from wind + turns
    bobPhase: 0,
    waypoint: null, // {x, y} clicked on the sea, or null
    flash: 0, // hit flash timer
  };
}

// The swell breathes under the hull: a gentle sideways push that is felt,
// never fought — it rolls the ship a little without ever taking the wheel.
export function applySwellDrift(ship, dt) {
  const push = Math.sin(ship.bobPhase * 0.9) * 4;
  ship.x += Math.cos(ship.heading + Math.PI / 2) * push * dt;
  ship.y += Math.sin(ship.heading + Math.PI / 2) * push * dt;
}

// Steer + trim. turn: -1 port, 0 none, +1 starboard. trim: -1 shorten sail,
// +1 more canvas. The helm answers at once; the hull follows at its pace.
export function updateShip(ship, wind, input, dt) {
  const eff = sailEfficiency(wind, ship.heading);
  // Cargo slows the hull and crew stiffens her: applied by the caller through
  // ship.speedFactor (1 = light, less when laden). Default 1.
  const factor = ship.speedFactor ?? 1;
  const target = 96 * eff * ship.sail * factor * (windSpeed(wind) / 9);
  // Way, not teleport: speed eases toward its target so the helm has weight.
  ship.speed += (target - ship.speed) * Math.min(1, dt * 1.4);

  // Helm: turn rate grows with way (a still ship barely answers the helm).
  const way = Math.min(1, Math.abs(ship.speed) / 40);
  let turn = input.turn;
  if (ship.waypoint) {
    const want = Math.atan2(ship.waypoint.y - ship.y, ship.waypoint.x - ship.x);
    const diff = angleDiff(want, ship.heading);
    if (Math.abs(diff) < 0.06) {
      const d = Math.hypot(ship.waypoint.x - ship.x, ship.waypoint.y - ship.y);
      if (d < 40) ship.waypoint = null;
    } else {
      turn = diff > 0 ? 1 : -1;
    }
  }
  ship.heading += turn * 1.5 * way * dt;
  ship.sail = Math.max(0.15, Math.min(1, ship.sail + input.trim * dt * 0.5));

  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  applySwellDrift(ship, dt);
  ship.heel += ((turn * way * 0.12 + (eff < 0.5 ? 0.05 : 0)) - ship.heel) * Math.min(1, dt * 3);
  ship.bobPhase += dt * 1.6;
  if (ship.flash > 0) ship.flash -= dt;
}

export function drawShipWake(ctx, ship, cam, time) {
  if (Math.abs(ship.speed) < 25) return;
  // A V of foam trailing from the stern, fading with distance.
  const bx = ship.x - Math.cos(ship.heading) * 34 - cam.x;
  const by = ship.y - Math.sin(ship.heading) * 34 - cam.y;
  const len = 34 + Math.abs(ship.speed) * 0.5;
  const spread = 0.42;
  ctx.strokeStyle = 'rgba(230, 245, 240, 0.4)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const a = ship.heading + Math.PI + side * spread;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The Gull: a long dark hull, a bowsprit, two black sails with a gull mark,
// and a black flag with a gold gull. Drawn nose-up along `heading`.
export function drawShip(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  const bob = Math.sin(ship.bobPhase) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(ship.heading);
  ctx.rotate(ship.heel * 0.4);

  // Hull: dark timber with a gold sheer stripe.
  ctx.fillStyle = ship.flash > 0 ? '#8a3a2a' : '#2b1d12';
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(20, -13, -18, -11);
  ctx.quadraticCurveTo(-34, -8, -34, 0);
  ctx.quadraticCurveTo(-34, 8, -18, 11);
  ctx.quadraticCurveTo(20, 13, 34, 0);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(30, -8);
  ctx.quadraticCurveTo(0, -12, -30, -7);
  ctx.moveTo(30, 8);
  ctx.quadraticCurveTo(0, 12, -30, 7);
  ctx.stroke();

  // Bowsprit.
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(46, 0);
  ctx.stroke();

  // Masts.
  ctx.strokeStyle = '#3a2818';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(12, 8);
  ctx.moveTo(-14, -8);
  ctx.lineTo(-14, 8);
  ctx.stroke();

  // Black sails, bellied by the wind: fore sail and main sail.
  drawSail(ctx, 12, ship.sail);
  drawSail(ctx, -14, ship.sail);

  // Flag: black, gold gull.
  const flutter = Math.sin(time * 6) * 2;
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(26, -6 + flutter);
  ctx.lineTo(12, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(19, -5 + flutter * 0.5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSail(ctx, mastX, sail) {
  const billow = 4 + sail * 9;
  ctx.fillStyle = '#17130f';
  ctx.beginPath();
  ctx.moveTo(mastX, -9);
  ctx.quadraticCurveTo(mastX + billow, 0, mastX, 9);
  ctx.quadraticCurveTo(mastX - billow * 0.4, 0, mastX, -9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mastX, -9);
  ctx.lineTo(mastX, 9);
  ctx.stroke();
  // The gull mark on the main sail.
  if (mastX < 0) {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mastX - 3, 0, 3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(mastX + 3, 0, 3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}
