// enemy.js — one job: the rival ships — their hunt, their guns, and the
// red- and striped-sailed silhouettes that read as enemies at a glance.

import { angleDiff } from './wind.js';

export function makeEnemy(id, x, y, kind) {
  const kinds = {
    widow: { name: 'Red Widow', hull: 70, speed: 62, guns: 3, sail: '#7a1f1f', flag: '#c0392b', reward: 90 },
    thorn: { name: 'HMS Thorn', hull: 110, speed: 48, guns: 4, sail: '#e8e0c8', flag: '#1f4d7a', reward: 150, stripe: true },
    eel: { name: 'Grinning Eel', hull: 55, speed: 78, guns: 2, sail: '#1f5c3a', flag: '#2ecc71', reward: 60 },
  };
  const k = kinds[kind] ?? kinds.widow;
  return {
    id,
    kind,
    name: k.name,
    x,
    y,
    heading: Math.atan2(0 - y, 0 - x),
    speed: 0,
    hull: k.hull,
    maxHull: k.hull,
    gunSpeed: k.speed,
    guns: k.guns,
    sailColor: k.sail,
    flagColor: k.flag,
    stripe: !!k.stripe,
    reward: k.reward,
    fireTimer: 2 + Math.random() * 3,
    sinkTimer: 0,
    sunk: false,
    bobPhase: Math.random() * 6,
    flash: 0,
  };
}

// Hunt the player: close to broadside range, then hold a parallel course and
// fire. A sunk ship drifts down over two seconds, then is gone.
export function updateEnemy(e, player, dt, onFire) {
  if (e.sunk) {
    e.sinkTimer -= dt;
    e.y += 6 * dt;
    return;
  }
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  // Keep a broadside bearing: aim to sit ~140px off the player's beam.
  const bearing = angleDiff(want, e.heading);
  let turn = 0;
  if (dist > 260) turn = bearing > 0 ? 1 : -1;
  else if (dist < 120) turn = bearing > 0 ? -1 : 1;
  else turn = Math.abs(angleDiff(want + Math.PI / 2, e.heading)) < Math.abs(angleDiff(want - Math.PI / 2, e.heading)) ? 1 : -1;
  e.heading += turn * 1.1 * dt;
  const target = dist > 200 ? e.gunSpeed : e.gunSpeed * 0.45;
  e.speed += (target - e.speed) * Math.min(1, dt);
  e.x += Math.cos(e.heading) * e.speed * dt;
  e.y += Math.sin(e.heading) * e.speed * dt;
  e.bobPhase += dt * 1.6;
  if (e.flash > 0) e.flash -= dt;

  e.fireTimer -= dt;
  if (e.fireTimer <= 0 && dist < 420 && e.hull > 0) {
    // Fire from the side facing the player.
    const side = angleDiff(want, e.heading) > 0 ? 1 : -1;
    onFire(e, side);
    e.fireTimer = 3.2 + Math.random() * 2.4;
  }
}

export function drawEnemy(ctx, e, cam, time) {
  const x = e.x - cam.x;
  const y = e.y - cam.y;
  const bob = Math.sin(e.bobPhase) * 1.5;
  const sink = e.sunk ? Math.max(0, 1 - e.sinkTimer / 2) : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(e.heading);
  ctx.globalAlpha = 1 - sink * 0.85;
  ctx.scale(1, 1 - sink * 0.4);

  ctx.fillStyle = e.flash > 0 ? '#8a3a2a' : '#33241a';
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(20, -13, -18, -11);
  ctx.quadraticCurveTo(-34, -8, -34, 0);
  ctx.quadraticCurveTo(-34, 8, -18, 11);
  ctx.quadraticCurveTo(20, 13, 34, 0);
  ctx.fill();
  ctx.strokeStyle = e.flagColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(30, -8);
  ctx.quadraticCurveTo(0, -12, -30, -7);
  ctx.moveTo(30, 8);
  ctx.quadraticCurveTo(0, 12, -30, 7);
  ctx.stroke();

  ctx.strokeStyle = '#3a2818';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(12, 8);
  ctx.moveTo(-14, -8);
  ctx.lineTo(-14, 8);
  ctx.stroke();

  drawEnemySail(ctx, 12, e);
  drawEnemySail(ctx, -14, e);

  const flutter = Math.sin(time * 6 + e.id) * 2;
  ctx.fillStyle = e.flagColor;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(26, -6 + flutter);
  ctx.lineTo(12, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hull bar, only while damaged.
  if (!e.sunk && e.hull < e.maxHull) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 26, y - 34, 52, 5);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(x - 25, y - 33, 50 * (e.hull / e.maxHull), 3);
  }
  // Name tag at range, so the horizon reads as named rivals.
  ctx.fillStyle = 'rgba(243, 230, 200, 0.85)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(e.name, x, y - 40);
}

function drawEnemySail(ctx, mastX, e) {
  ctx.fillStyle = e.sailColor;
  ctx.beginPath();
  ctx.moveTo(mastX, -9);
  ctx.quadraticCurveTo(mastX + 8, 0, mastX, 9);
  ctx.quadraticCurveTo(mastX - 3, 0, mastX, -9);
  ctx.fill();
  if (e.stripe) {
    ctx.strokeStyle = '#1f4d7a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mastX, -5);
    ctx.lineTo(mastX, 5);
    ctx.stroke();
  }
}
