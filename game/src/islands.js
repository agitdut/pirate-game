// islands.js — one job: the land — islands, ports with their prices, and the
// X-marks-the-spot treasure the chart promises.

import { range, rangeInt } from './rng.js';

export function makeIslands(rand) {
  const defs = [
    { name: 'Port Gullrest', x: 420, y: 560, r: 150, port: true, prices: { rum: 6, spice: 14, silk: 22 } },
    { name: 'Isle of Gulls', x: 1500, y: 420, r: 110, port: false },
    { name: 'Dead Man\u2019s Cay', x: 2600, y: 700, r: 130, port: false },
    { name: 'Port Thornwick', x: 3750, y: 520, r: 150, port: true, prices: { rum: 9, spice: 10, silk: 26 } },
    { name: 'Turtle Back', x: 900, y: 1900, r: 120, port: false },
    { name: 'The Sisters', x: 2100, y: 2450, r: 140, port: false },
    { name: 'Port Saltmouth', x: 3600, y: 2350, r: 150, port: true, prices: { rum: 5, spice: 18, silk: 16 } },
    { name: 'Wreck Reef', x: 3300, y: 1500, r: 90, port: false },
  ];
  const islands = defs.map((d) => ({
    ...d,
    palms: Array.from({ length: rangeInt(rand, 3, 6) }, () => ({
      a: rand() * Math.PI * 2,
      d: d.r * (0.35 + rand() * 0.45),
    })),
    rocks: Array.from({ length: rangeInt(rand, 2, 4) }, () => ({
      a: rand() * Math.PI * 2,
      d: d.r * (0.5 + rand() * 0.4),
      r: 8 + rand() * 12,
    })),
  }));
  // X marks: three buried chests, one per region of the chart.
  const treasures = [
    { x: 1150, y: 1250, dug: false, value: 120 },
    { x: 2950, y: 1750, dug: false, value: 150 },
    { x: 1750, y: 900, dug: false, value: 100 },
  ];
  // Drifting wrecks: sail over one for a little salvage.
  const wrecks = Array.from({ length: 5 }, () => ({
    x: range(rand, 500, 3700),
    y: range(rand, 400, 2600),
    taken: false,
    value: rangeInt(rand, 15, 40),
    phase: rand() * 6,
  }));
  return { islands, treasures, wrecks };
}

export function drawIslands(ctx, world, cam, viewW, viewH, time) {
  for (const isle of world.islands) {
    const x = isle.x - cam.x;
    const y = isle.y - cam.y;
    if (x < -isle.r - 60 || x > viewW + isle.r + 60 || y < -isle.r - 60 || y > viewH + isle.r + 60) continue;
    // Shallow water ring.
    ctx.fillStyle = 'rgba(64, 160, 140, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, isle.r + 26, 0, Math.PI * 2);
    ctx.fill();
    // Sand.
    ctx.fillStyle = '#d9c08a';
    ctx.beginPath();
    ctx.arc(x, y, isle.r, 0, Math.PI * 2);
    ctx.fill();
    // Green heart.
    ctx.fillStyle = '#5d8a4a';
    ctx.beginPath();
    ctx.arc(x, y, isle.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    // Rocks.
    ctx.fillStyle = '#8a7a5c';
    for (const rock of isle.rocks) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(rock.a) * rock.d, y + Math.sin(rock.a) * rock.d, rock.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Palms: a trunk and five fronds.
    for (const palm of isle.palms) {
      const px = x + Math.cos(palm.a) * palm.d;
      const py = y + Math.sin(palm.a) * palm.d;
      ctx.strokeStyle = '#6a4a26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 3, py - 12);
      ctx.stroke();
      ctx.strokeStyle = '#3f7a34';
      ctx.lineWidth = 2;
      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2 + time * 0.1;
        ctx.beginPath();
        ctx.moveTo(px + 3, py - 12);
        ctx.quadraticCurveTo(px + 3 + Math.cos(a) * 10, py - 12 + Math.sin(a) * 8, px + 3 + Math.cos(a) * 14, py - 12 + Math.sin(a) * 14);
        ctx.stroke();
      }
    }
    // Name on the chart.
    ctx.fillStyle = '#2b1d12';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(isle.name, x, y + isle.r + 20);
    if (islandIsPort(isle)) {
      // A port flies a blue ensign and shows its anchor mark.
      ctx.fillStyle = '#1f4d7a';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText('\u2693', x, y - isle.r * 0.4);
      ctx.fillStyle = '#9fc6e2';
      ctx.font = '11px Georgia, serif';
      ctx.fillText('PORT — press F to dock', x, y + isle.r + 38);
    }
  }
  drawTreasures(ctx, world, cam, time);
  drawWrecks(ctx, world, cam, viewH, time);
}

export function islandIsPort(isle) {
  return !!isle.port;
}

function drawTreasures(ctx, world, cam, time) {
  for (const t of world.treasures) {
    if (t.dug) continue;
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    const pulse = 1 + 0.12 * Math.sin(time * 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -11);
    ctx.lineTo(11, 11);
    ctx.moveTo(11, -11);
    ctx.lineTo(-11, 11);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(243, 230, 200, 0.85)';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('X marks the spot — press F to dig', x, y + 26);
  }
}

function drawWrecks(ctx, world, cam, viewH, time) {
  for (const w of world.wrecks) {
    if (w.taken) continue;
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    const bob = Math.sin(time * 1.4 + w.phase) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(0.5);
    ctx.fillStyle = '#6a4a26';
    ctx.fillRect(-14, -4, 28, 8);
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-10, -16);
    ctx.stroke();
    ctx.restore();
    if (y > 24 && y < viewH - 12) {
      ctx.fillStyle = 'rgba(243, 230, 200, 0.7)';
      ctx.font = '10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('wreck — sail over to salvage', x, y + 24);
    }
  }
}

// The nearest thing the player can interact with: a port in docking range, a
// treasure in digging range, or nothing.
export function nearestInteraction(world, ship) {
  for (const isle of world.islands) {
    if (isle.port && Math.hypot(ship.x - isle.x, ship.y - isle.y) < isle.r + 90) {
      return { kind: 'port', target: isle };
    }
  }
  for (const t of world.treasures) {
    if (!t.dug && Math.hypot(ship.x - t.x, ship.y - t.y) < 70) {
      return { kind: 'treasure', target: t };
    }
  }
  return null;
}
