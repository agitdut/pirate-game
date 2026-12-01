// hud.js — one job: everything drawn over the sea — the top bar, the
// crew-and-cargo panel, the wind compass, the cannon buttons and the screens.

import { windName, windSpeed, windArrow } from './wind.js';
import { GOODS, GOOD_NAME, cargoWeight, CARGO_CAPACITY } from './cargo.js';
import { CANNON_RANGE } from './cannon.js';

export const PANEL_W = 250;

export function drawTopBar(ctx, ledger, ship, viewW) {
  ctx.fillStyle = 'rgba(13, 27, 38, 0.72)';
  ctx.fillRect(0, 0, viewW, 44);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Salt & Powder', 16, 29);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#d9a441';
  ctx.fillText(`\u{1FA99} ${ledger.gold} gold`, 210, 28);
  ctx.fillStyle = '#f3e6c8';
  ctx.fillText(`Day ${ledger.day} · Ships sunk ${ledger.sunk}`, 340, 28);
  // Hull bar — sits between the day count and the goal line, clear of both.
  const bx = 560;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(bx, 14, 150, 14);
  ctx.fillStyle = ship.hull > 40 ? '#7fb069' : '#e74c3c';
  ctx.fillRect(bx + 1, 15, 148 * (ship.hull / ship.maxHull), 12);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Hull ${Math.round(ship.hull)}`, bx + 158, 27);
  // Goal.
  ctx.fillStyle = '#d9a441';
  ctx.textAlign = 'right';
  ctx.fillText('First to 500 gold wins the ledger', viewW - 16, 28);
  ctx.textAlign = 'left';
}

export function drawCrewCargoPanel(ctx, ledger, ship, viewW, viewH) {
  const x = viewW - PANEL_W - 12;
  const y = 56;
  const h = 260;
  ctx.fillStyle = 'rgba(20, 32, 40, 0.82)';
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, PANEL_W, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Crew & Cargo', x + 14, y + 24);
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.5)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 32);
  ctx.lineTo(x + PANEL_W - 14, y + 32);
  ctx.stroke();

  ctx.fillStyle = '#f3e6c8';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Crew  ${ledger.crew} / ${ledger.maxCrew} hands`, x + 14, y + 56);
  ctx.fillText(`Guns reload in ${reloadSeconds(ledger)}s`, x + 14, y + 78);
  const w = cargoWeight(ledger);
  ctx.fillText(`Hold  ${w} / ${CARGO_CAPACITY} crates`, x + 14, y + 100);
  // Hold bar.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x + 14, y + 108, PANEL_W - 28, 8);
  ctx.fillStyle = '#c98f2e';
  ctx.fillRect(x + 15, y + 109, (PANEL_W - 30) * (w / CARGO_CAPACITY), 6);
  let row = y + 138;
  for (const g of GOODS) {
    ctx.fillStyle = '#f3e6c8';
    ctx.fillText(`${GOOD_NAME[g]}`, x + 14, row);
    ctx.fillStyle = '#d9a441';
    ctx.textAlign = 'right';
    ctx.fillText(`${ledger.cargo[g] || 0} crates`, x + PANEL_W - 14, row);
    ctx.textAlign = 'left';
    row += 22;
  }
  // How long the rum lasts: the crew drinks its share every day, or deserts.
  const dailyRum = Math.ceil(ledger.crew / 6);
  const rumDays = dailyRum > 0 ? Math.floor((ledger.cargo.rum || 0) / dailyRum) : 0;
  ctx.fillStyle = rumDays > 0 ? '#f3e6c8' : '#e74c3c';
  ctx.fillText(`Rum feeds the crew ${rumDays} more day${rumDays === 1 ? '' : 's'}`, x + 14, row);
  ctx.fillStyle = 'rgba(243, 230, 200, 0.75)';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Cargo slows the hull.', x + 14, y + h - 26);
  ctx.fillText('Crew fires the guns quicker.', x + 14, y + h - 10);
}

function reloadSeconds(ledger) {
  const ratio = ledger.crew / ledger.maxCrew;
  return (3.0 - ratio * 1.6).toFixed(1);
}

export function drawWindCompass(ctx, wind, viewW, viewH) {
  const x = 84;
  const y = viewH - 84;
  ctx.fillStyle = 'rgba(20, 32, 40, 0.82)';
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const a = windArrow(wind, x, y, 62);
  ctx.strokeStyle = '#f3e6c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(a.x1, a.y1);
  ctx.lineTo(a.x2, a.y2);
  ctx.stroke();
  // Arrowhead.
  ctx.fillStyle = '#f3e6c8';
  ctx.save();
  ctx.translate(a.x2, a.y2);
  ctx.rotate(wind.direction);
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-5, -6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WIND', x, y - 62);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`${windName(wind.direction)} ${Math.round(windSpeed(wind))} kn`, x, y + 68);
  ctx.textAlign = 'left';
}

export function drawCannonButtons(ctx, guns, viewW, viewH) {
  const y = viewH - 64;
  drawOneButton(ctx, 200, y, 'Q — PORT', guns.portTimer, guns.reload ?? 2.2);
  drawOneButton(ctx, viewW - 200, y, 'E — STARBOARD', guns.starboardTimer, guns.reload ?? 2.2);
}

function drawOneButton(ctx, cx, y, label, timer, reload) {
  const w = 150;
  const ready = timer <= 0;
  ctx.fillStyle = ready ? 'rgba(122, 31, 31, 0.9)' : 'rgba(60, 60, 60, 0.85)';
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.5;
  roundRect(ctx, cx - w / 2, y - 22, w, 44, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f3e6c8';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(ready ? label : `loading… ${timer.toFixed(1)}s`, cx, y + 5);
  ctx.textAlign = 'left';
}

export function drawMessage(ctx, ledger, viewW) {
  if (ledger.messageTimer <= 0 || !ledger.message) return;
  ctx.font = 'italic 16px Georgia, serif';
  const w = ctx.measureText(ledger.message).width + 28;
  ctx.fillStyle = 'rgba(13, 27, 38, 0.8)';
  roundRect(ctx, (viewW - w) / 2, 56, w, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#f3e6c8';
  ctx.textAlign = 'center';
  ctx.fillText(ledger.message, viewW / 2, 77);
  ctx.textAlign = 'left';
}

export function drawScreens(ctx, screen, ledger, viewW, viewH) {
  if (screen === 'title') {
    ctx.fillStyle = 'rgba(10, 20, 28, 0.62)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#f3e6c8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('Salt & Powder', viewW / 2, viewH / 2 - 90);
    ctx.fillStyle = '#d9a441';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('A pirate game of wind, guns and gold', viewW / 2, viewH / 2 - 52);
    ctx.fillStyle = '#f3e6c8';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Sail The Black Gull. Mind the wind, mind the hold, mind the guns.', viewW / 2, viewH / 2 + 6);
    ctx.fillText('Sink rivals, trade at ports, dig where the X marks the spot.', viewW / 2, viewH / 2 + 34);
    ctx.fillText('First to 500 gold wins the ledger.', viewW / 2, viewH / 2 + 62);
    ctx.fillStyle = '#d9a441';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Click or press any key to set sail', viewW / 2, viewH / 2 + 118);
    ctx.textAlign = 'left';
  } else if (screen === 'over') {
    ctx.fillStyle = 'rgba(10, 20, 28, 0.7)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#e74c3c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The Gull goes down!', viewW / 2, viewH / 2 - 40);
    ctx.fillStyle = '#f3e6c8';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Gold ${ledger.gold} · Ships sunk ${ledger.sunk} · Day ${ledger.day}`, viewW / 2, viewH / 2 + 8);
    ctx.fillStyle = '#d9a441';
    ctx.fillText('Press R to sail again', viewW / 2, viewH / 2 + 56);
    ctx.textAlign = 'left';
  } else if (screen === 'won') {
    ctx.fillStyle = 'rgba(10, 20, 28, 0.7)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#d9a441';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The ledger is yours!', viewW / 2, viewH / 2 - 40);
    ctx.fillStyle = '#f3e6c8';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`500 gold · Ships sunk ${ledger.sunk} · Day ${ledger.day}`, viewW / 2, viewH / 2 + 8);
    ctx.fillStyle = '#d9a441';
    ctx.fillText('Press R to sail again', viewW / 2, viewH / 2 + 56);
    ctx.textAlign = 'left';
  } else if (screen === 'paused') {
    ctx.fillStyle = 'rgba(10, 20, 28, 0.55)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#f3e6c8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('Becalmed — paused', viewW / 2, viewH / 2);
    ctx.textAlign = 'left';
  }
}

export function drawTradePanel(ctx, port, ledger, viewW, viewH) {
  const w = 420;
  const h = 300;
  const x = (viewW - w) / 2;
  const y = (viewH - h) / 2;
  ctx.fillStyle = 'rgba(16, 26, 34, 0.94)';
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${port.name} — trading post`, x + 20, y + 34);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Your gold: ${ledger.gold} · Hold: ${cargoWeight(ledger)}/${CARGO_CAPACITY}`, x + 20, y + 60);
  let row = y + 96;
  for (const g of GOODS) {
    ctx.fillStyle = '#f3e6c8';
    ctx.fillText(`${GOOD_NAME[g]} — buy ${port.prices[g]}g · sell ${Math.max(2, Math.round(port.prices[g] * 1.5))}g`, x + 20, row);
    ctx.fillStyle = '#d9a441';
    ctx.textAlign = 'right';
    ctx.fillText(`you hold ${ledger.cargo[g] || 0}`, x + w - 20, row);
    ctx.textAlign = 'left';
    row += 26;
  }
  ctx.fillStyle = '#f3e6c8';
  ctx.fillText('1/2/3 buy rum/spice/silk · 4/5/6 sell · 7 hire crew (12g) · 8 repair (10g)', x + 20, row + 8);
  ctx.fillText('9 jettison a crate · F or Esc close', x + 20, row + 32);
  ctx.fillStyle = 'rgba(243, 230, 200, 0.75)';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Prices differ by port — buy low at Saltmouth, sell high at Thornwick.', x + 20, y + h - 16);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
