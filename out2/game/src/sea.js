// sea.js — one job: drawing the sea itself — the water, the swell, and the
// parchment chart laid over it (grid, compass rose, dotted trade routes).

export const WORLD_W = 4200;
export const WORLD_H = 3000;

// Deep-water palette: teal water, parchment chart lines, foam white.
export const SEA_DEEP = '#0e3a4a';
export const SEA_SHALLOW = '#1d6a72';
export const CHART_LINE = 'rgba(243, 230, 200, 0.16)';
export const CHART_FAINT = 'rgba(243, 230, 200, 0.08)';

export function makeSea(rand) {
  // Fixed swell crests: a few dozen long wave lines that roll with time.
  const swells = [];
  for (let i = 0; i < 46; i++) {
    swells.push({
      x: rand() * WORLD_W,
      y: rand() * WORLD_H,
      len: 120 + rand() * 260,
      angle: rand() * Math.PI,
      phase: rand() * Math.PI * 2,
      speed: 0.25 + rand() * 0.45,
    });
  }
  // Dotted trade routes between the ports, drawn on the chart.
  const routes = [
    [[420, 560], [1500, 420], [2600, 700], [3750, 520]],
    [[420, 560], [900, 1900], [2100, 2450], [3600, 2350]],
    [[3750, 520], [3300, 1500], [3600, 2350]],
  ];
  return { swells, routes, time: 0 };
}

export function updateSea(sea, dt) {
  sea.time += dt;
}

export function drawSea(ctx, sea, cam, viewW, viewH) {
  // Water: vertical gradient, deep at the top of the screen to shallower below.
  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  g.addColorStop(0, SEA_DEEP);
  g.addColorStop(1, SEA_SHALLOW);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewW, viewH);

  // Chart grid, in world space so it slides with the camera.
  ctx.strokeStyle = CHART_LINE;
  ctx.lineWidth = 1;
  const grid = 300;
  const x0 = Math.floor(cam.x / grid) * grid;
  const y0 = Math.floor(cam.y / grid) * grid;
  ctx.beginPath();
  for (let x = x0; x < cam.x + viewW + grid; x += grid) {
    ctx.moveTo(x - cam.x, 0);
    ctx.lineTo(x - cam.x, viewH);
  }
  for (let y = y0; y < cam.y + viewH + grid; y += grid) {
    ctx.moveTo(0, y - cam.y);
    ctx.lineTo(viewW, y - cam.y);
  }
  ctx.stroke();

  // Faint latitude ticks along the top of the chart.
  ctx.fillStyle = CHART_FAINT;
  ctx.font = '11px Georgia, serif';
  for (let x = x0; x < cam.x + viewW + grid; x += grid) {
    ctx.fillText(`${Math.round(x / 60)}°`, x - cam.x + 4, 16);
  }

  drawRoutes(ctx, sea, cam);
  drawSwell(ctx, sea, cam, viewW, viewH);
  drawCompassRose(ctx, cam, viewW, viewH, sea.time);
}

function drawRoutes(ctx, sea, cam) {
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 9]);
  for (const route of sea.routes) {
    ctx.beginPath();
    route.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
      else ctx.lineTo(x - cam.x, y - cam.y);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawSwell(ctx, sea, cam, viewW, viewH) {
  ctx.strokeStyle = 'rgba(220, 240, 235, 0.20)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const s of sea.swells) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -320 || sx > viewW + 320 || sy < -80 || sy > viewH + 80) continue;
    // The crest breathes: its length swells and ebbs with the sea's time.
    const breathe = 0.75 + 0.25 * Math.sin(sea.time * s.speed + s.phase);
    const dx = Math.cos(s.angle) * (s.len / 2) * breathe;
    const dy = Math.sin(s.angle) * (s.len / 2) * breathe;
    ctx.globalAlpha = 0.10 + 0.10 * Math.sin(sea.time * s.speed + s.phase);
    ctx.beginPath();
    ctx.moveTo(sx - dx, sy - dy);
    ctx.lineTo(sx + dx, sy + dy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// A compass rose pinned to the chart's right edge, below the crew panel: it
// turns with nothing — north is always up — and its needle shows the wind.
function drawCompassRose(ctx, cam, viewW, viewH, time) {
  const cx = viewW - 58;
  const cy = 372;
  const r = 44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(243, 230, 200, 0.55)';
  ctx.fillStyle = 'rgba(13, 27, 38, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Eight points, long for the cardinals.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const len = i % 2 === 0 ? r - 6 : r - 16;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r + 13);
  ctx.fillText('E', r - 13, 0);
  ctx.fillText('S', 0, r - 13);
  ctx.fillText('W', -r + 13, 0);
  ctx.restore();
}
