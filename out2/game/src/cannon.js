// cannon.js — one job: the guns — the arc drawn on the water, the balls in
// flight, the splashes and the smoke that give a broadside its weight.

export const CANNON_RANGE = 300;
export const CANNON_SPREAD = 0.35; // radians of cone per broadside

export function makeGuns() {
  return {
    balls: [], // {x,y,vx,vy,life,from}
    splashes: [], // {x,y,r,life}
    smokes: [], // {x,y,r,life}
    portTimer: 0,
    starboardTimer: 0,
    // The arc the player is aiming down right now: drawn before firing.
    aimSide: 0, // -1 port, +1 starboard, 0 none
    aimPulse: 0,
  };
}

// Fire a broadside. side -1 = port, +1 = starboard. Returns false while the
// guns are still reloading (reload time set by the caller via guns.reload).
export function fireBroadside(guns, ship, side, count, onBoom) {
  const timer = side < 0 ? guns.portTimer : guns.starboardTimer;
  if (timer > 0) return false;
  if (side < 0) guns.portTimer = guns.reload ?? 2.2;
  else guns.starboardTimer = guns.reload ?? 2.2;
  const base = ship.heading + (side * Math.PI) / 2;
  for (let i = 0; i < count; i++) {
    const a = base + (i - (count - 1) / 2) * (CANNON_SPREAD / Math.max(1, count - 1)) * 1.6;
    const ox = ship.x + Math.cos(ship.heading + (side * Math.PI) / 2) * 14 + Math.cos(ship.heading) * (i - (count - 1) / 2) * 12;
    const oy = ship.y + Math.sin(ship.heading + (side * Math.PI) / 2) * 14 + Math.sin(ship.heading) * (i - (count - 1) / 2) * 12;
    guns.balls.push({
      x: ox,
      y: oy,
      vx: Math.cos(a) * 520,
      vy: Math.sin(a) * 520,
      life: CANNON_RANGE / 520,
      from: 'player',
    });
    guns.smokes.push({ x: ox, y: oy, r: 6, life: 0.9 });
  }
  guns.aimSide = side;
  guns.aimPulse = 0.5;
  if (onBoom) onBoom();
  return true;
}

export function updateGuns(guns, dt) {
  if (guns.portTimer > 0) guns.portTimer -= dt;
  if (guns.starboardTimer > 0) guns.starboardTimer -= dt;
  if (guns.aimPulse > 0) guns.aimPulse -= dt;
  for (const b of guns.balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    // A spent ball kisses the water and raises a plume.
    if (b.life <= 0) guns.splashes.push({ x: b.x, y: b.y, r: 4, life: 0.7 });
  }
  guns.balls = guns.balls.filter((b) => b.life > 0);
  for (const s of guns.splashes) {
    s.r += 42 * dt;
    s.life -= dt;
  }
  guns.splashes = guns.splashes.filter((s) => s.life > 0);
  for (const s of guns.smokes) {
    s.r += 26 * dt;
    s.life -= dt;
  }
  guns.smokes = guns.smokes.filter((s) => s.life > 0);
}

// The cannon arc: a dashed cone on the water from the ship's side, showing
// where the next broadside will fall, with a range ring at its end.
export function drawCannonArc(ctx, ship, side, cam, pulse) {
  const base = ship.heading + (side * Math.PI) / 2;
  const ox = ship.x - cam.x;
  const oy = ship.y - cam.y;
  const alpha = 0.35 + 0.3 * Math.max(0, pulse);
  ctx.save();
  ctx.strokeStyle = `rgba(243, 230, 200, ${alpha})`;
  ctx.fillStyle = `rgba(243, 230, 200, ${0.06 + 0.05 * Math.max(0, pulse)})`;
  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 2;
  // Cone edges.
  for (const edge of [-CANNON_SPREAD / 2, CANNON_SPREAD / 2]) {
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(base + edge) * CANNON_RANGE, oy + Math.sin(base + edge) * CANNON_RANGE);
    ctx.stroke();
  }
  // The cone itself, faintly filled.
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, CANNON_RANGE, base - CANNON_SPREAD / 2, base + CANNON_SPREAD / 2);
  ctx.closePath();
  ctx.fill();
  // Range ring at the far end.
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.arc(ox, oy, CANNON_RANGE, base - CANNON_SPREAD / 2, base + CANNON_SPREAD / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Small chevrons down the middle of the arc, pointing at the target.
  ctx.fillStyle = `rgba(243, 230, 200, ${alpha})`;
  for (let d = 90; d <= CANNON_RANGE - 30; d += 70) {
    const cx = ox + Math.cos(base) * d;
    const cy = oy + Math.sin(base) * d;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(base);
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawShots(ctx, guns, cam) {
  for (const s of guns.smokes) {
    ctx.fillStyle = `rgba(220, 220, 210, ${Math.max(0, s.life * 0.45)})`;
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of guns.splashes) {
    ctx.strokeStyle = `rgba(230, 245, 240, ${Math.max(0, s.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, s.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const b of guns.balls) {
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(b.x - cam.x, b.y - cam.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 140, 0.8)';
    ctx.beginPath();
    ctx.arc(b.x - cam.x - b.vx * 0.008, b.y - cam.y - b.vy * 0.008, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}
