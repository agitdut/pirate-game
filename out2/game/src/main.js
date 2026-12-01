// main.js — one job: the game itself — boot, the loop, collisions, docking,
// winning and losing, and tying every other file together.

import { mulberry32 } from './rng.js';
import { makeWind, updateWind, windSpeed } from './wind.js';
import { makeSea, updateSea, drawSea, WORLD_W, WORLD_H } from './sea.js';
import { makeShip, updateShip, drawShip, drawShipWake } from './ship.js';
import { makeEnemy, updateEnemy, drawEnemy } from './enemy.js';
import { makeGuns, fireBroadside, updateGuns, drawCannonArc, drawShots, CANNON_RANGE } from './cannon.js';
import { makeIslands, drawIslands, nearestInteraction } from './islands.js';
import { makeLedger, speedFactor, reloadTime, setMessage, updateLedger, buyGood, sellGood, hireCrew, repairHull, jettisonCargo, GOODS } from './cargo.js';
import { drawTopBar, drawCrewCargoPanel, drawWindCompass, drawCannonButtons, drawMessage, drawScreens, drawTradePanel } from './hud.js';
import { makeAudio, playCannon, playSplash, playCoin, playHit, playCreak, toggleMute } from './audio.js';
import { makeInput, attachInput, pollInput, consume, clearPressed } from './input.js';
import { shotParam, poseShot } from './shots.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const VIEW_W = 1280;
const VIEW_H = 720;
const WIN_GOLD = 500;

const rand = mulberry32(20261130);
const wind = makeWind(rand);
const sea = makeSea(rand);
const world = makeIslands(rand);
const ship = makeShip(1500, 1350, -0.5);
const ledger = makeLedger();
const guns = makeGuns();
const audio = makeAudio();
const input = makeInput();
attachInput(input, canvas);

const enemies = [
  makeEnemy(1, 2400, 900, 'widow'),
  makeEnemy(2, 900, 2100, 'eel'),
  makeEnemy(3, 3200, 1800, 'thorn'),
];
let enemySeq = 4;

const game = {
  screen: 'title', // title | play | paused | over | won | trade
  ship,
  enemies,
  guns,
  wind,
  world,
  ledger,
  frozen: false,
  tradePort: null,
  cam: { x: 0, y: 0 },
  time: 0,
};

const shot = shotParam();
if (shot) poseShot(game, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function step(dt) {
  pollInput(input);
  if (consume(input, 'm')) toggleMute(audio);
  if (consume(input, 'r') && (game.screen === 'over' || game.screen === 'won')) restart();

  if (game.screen === 'title') {
    updateSea(sea, dt);
    game.time += dt;
    if (input.anyKey) {
      game.screen = 'play';
      setMessage(ledger, 'Set sail! First to 500 gold wins the ledger.');
    }
    clearPressed(input);
    return;
  }
  if (game.screen === 'paused') {
    if (consume(input, 'p') || consume(input, 'escape')) game.screen = 'play';
    clearPressed(input);
    return;
  }
  if (game.screen === 'over' || game.screen === 'won') {
    clearPressed(input);
    return;
  }
  if (game.frozen) {
    // A posed screenshot scene: the sea still breathes, nothing else moves.
    updateSea(sea, dt);
    game.time += dt;
    // The camera follows the ship, unless the pose frames the shot itself.
    const cx = game.camOverride ? game.camOverride.x : clamp(ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
    const cy = game.camOverride ? game.camOverride.y : clamp(ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
    game.cam.x = cx;
    game.cam.y = cy;
    return;
  }

  if (game.screen === 'trade') {
    tradeKeys();
    if (input.interact || consume(input, 'escape')) game.screen = 'play';
    clearPressed(input);
    return;
  }

  if (consume(input, 'p')) {
    game.screen = 'paused';
    clearPressed(input);
    return;
  }

  game.time += dt;
  updateSea(sea, dt);
  updateWind(wind, dt, Math.random);
  updateLedger(ledger, dt);
  playCreak(audio, dt);

  ship.speedFactor = speedFactor(ledger);
  updateShip(ship, wind, input, dt);
  collideIslands();
  clampWorld();
  collectWrecks();

  guns.reload = reloadTime(ledger);
  if (input.firePort) tryFire(-1);
  if (input.fireStarboard) tryFire(1);
  if (input.fireBoth) {
    tryFire(-1);
    tryFire(1);
  }
  // The arc follows the side the player is aiming down.
  if (input.firePort) guns.aimSide = -1;
  else if (input.fireStarboard) guns.aimSide = 1;
  updateGuns(guns, dt);
  resolveShots();

  for (const e of enemies) {
    updateEnemy(e, ship, dt, (foe, side) => enemyFire(foe, side));
  }
  respawnEnemies();

  // Click the sea: set a heading for the helm to steer to.
  if (input.click) {
    ship.waypoint = { x: input.click.x + game.cam.x, y: input.click.y + game.cam.y };
    input.click = null;
  }

  if (input.interact) {
    const near = nearestInteraction(world, ship);
    if (near && near.kind === 'port') {
      game.tradePort = near.target;
      game.screen = 'trade';
    } else if (near && near.kind === 'treasure') {
      near.target.dug = true;
      ledger.gold += near.target.value;
      playCoin(audio);
      setMessage(ledger, `Dug up ${near.target.value} gold! The chart never lies.`);
    }
  }

  // Camera follows the Gull, clamped to the chart.
  game.cam.x = clamp(ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  game.cam.y = clamp(ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);

  if (ship.hull <= 0) {
    ship.hull = 0;
    game.screen = 'over';
  } else if (ledger.gold >= WIN_GOLD) {
    game.screen = 'won';
  }
  clearPressed(input);
}

function tryFire(side) {
  if (fireBroadside(guns, ship, side, 3, () => playCannon(audio))) {
    guns.aimSide = side;
  }
}

function enemyFire(foe, side) {
  const base = foe.heading + (side * Math.PI) / 2;
  for (let i = 0; i < foe.guns; i++) {
    const a = base + (i - (foe.guns - 1) / 2) * 0.12;
    const ox = foe.x + Math.cos(foe.heading + (side * Math.PI) / 2) * 14;
    const oy = foe.y + Math.sin(foe.heading + (side * Math.PI) / 2) * 14;
    guns.balls.push({ x: ox, y: oy, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, life: CANNON_RANGE / 460, from: 'enemy' });
    guns.smokes.push({ x: ox, y: oy, r: 6, life: 0.9 });
  }
  playCannon(audio);
}

function resolveShots() {
  for (const b of guns.balls) {
    if (b.life <= 0) continue;
    if (b.from === 'player') {
      for (const e of enemies) {
        if (e.sunk || e.hull <= 0) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < 34) {
          e.hull -= 12 + Math.random() * 8;
          e.flash = 0.25;
          b.life = 0;
          guns.splashes.push({ x: b.x, y: b.y, r: 6, life: 0.6 });
          playHit(audio);
          if (e.hull <= 0) sinkEnemy(e);
          break;
        }
      }
    } else {
      if (Math.hypot(b.x - ship.x, b.y - ship.y) < 32) {
        ship.hull -= 6 + Math.random() * 5;
        ship.flash = 0.3;
        b.life = 0;
        playHit(audio);
        setMessage(ledger, 'Hit! The hull groans — mind the guns.');
      }
    }
  }
}

function sinkEnemy(e) {
  e.sunk = true;
  e.sinkTimer = 2;
  ledger.sunk += 1;
  ledger.gold += e.reward;
  playCoin(audio);
  setMessage(ledger, `${e.name} goes down! Salvaged ${e.reward} gold.`);
}

function respawnEnemies() {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.sunk && e.sinkTimer <= 0) {
      const kinds = ['widow', 'eel', 'thorn'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const angle = Math.random() * Math.PI * 2;
      const nx = clamp(ship.x + Math.cos(angle) * 900, 300, WORLD_W - 300);
      const ny = clamp(ship.y + Math.sin(angle) * 900, 300, WORLD_H - 300);
      enemies[i] = makeEnemy(enemySeq++, nx, ny, kind);
    }
  }
}

function collideIslands() {
  for (const isle of world.islands) {
    const dx = ship.x - isle.x;
    const dy = ship.y - isle.y;
    const d = Math.hypot(dx, dy);
    const min = isle.r + 22;
    if (d < min && d > 0.01) {
      ship.x = isle.x + (dx / d) * min;
      ship.y = isle.y + (dy / d) * min;
      ship.speed *= 0.4;
    }
  }
}

function clampWorld() {
  if (ship.x < 40) { ship.x = 40; ship.speed *= 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.speed *= 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.speed *= 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.speed *= 0.5; }
}

function collectWrecks() {
  for (const w of world.wrecks) {
    if (!w.taken && Math.hypot(ship.x - w.x, ship.y - w.y) < 46) {
      w.taken = true;
      ledger.gold += w.value;
      playCoin(audio);
      setMessage(ledger, `Salvaged ${w.value} gold from a wreck.`);
    }
  }
}

function tradeKeys() {
  const port = game.tradePort;
  if (!port) return;
  if (consume(input, '1')) buyGood(ledger, port, 'rum');
  if (consume(input, '2')) buyGood(ledger, port, 'spice');
  if (consume(input, '3')) buyGood(ledger, port, 'silk');
  if (consume(input, '4')) sellGood(ledger, port, 'rum');
  if (consume(input, '5')) sellGood(ledger, port, 'spice');
  if (consume(input, '6')) sellGood(ledger, port, 'silk');
  if (consume(input, '7')) hireCrew(ledger);
  if (consume(input, '8')) repairHull(ledger, ship);
  if (consume(input, '9')) jettisonCargo(ledger);
}

function restart() {
  const fresh = makeShip(1500, 1350, -0.5);
  Object.assign(ship, fresh);
  Object.assign(ledger, makeLedger());
  enemies.length = 0;
  enemies.push(
    makeEnemy(1, 2400, 900, 'widow'),
    makeEnemy(2, 900, 2100, 'eel'),
    makeEnemy(3, 3200, 1800, 'thorn'),
  );
  guns.balls.length = 0;
  guns.splashes.length = 0;
  guns.smokes.length = 0;
  game.screen = 'play';
  setMessage(ledger, 'A new Gull, a new ledger. Set sail!');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function render() {
  drawSea(ctx, sea, game.cam, VIEW_W, VIEW_H);
  drawIslands(ctx, world, game.cam, VIEW_W, VIEW_H, game.time);
  drawShipWake(ctx, ship, game.cam, game.time);
  for (const e of enemies) drawEnemy(ctx, e, game.cam, game.time);
  drawShip(ctx, ship, game.cam, game.time);
  // The cannon arc: drawn on the water while aiming, just after firing, or
  // while a posed screenshot holds it up.
  if (guns.aimSide !== 0 && (input.firePort || input.fireStarboard || guns.aimPulse > 0)) {
    drawCannonArc(ctx, ship, guns.aimSide, game.cam, guns.aimPulse);
  }
  drawShots(ctx, guns, game.cam);
  drawTopBar(ctx, ledger, ship, VIEW_W);
  drawCrewCargoPanel(ctx, ledger, ship, VIEW_W, VIEW_H);
  drawWindCompass(ctx, wind, VIEW_W, VIEW_H);
  drawCannonButtons(ctx, guns, VIEW_W, VIEW_H);
  drawMessage(ctx, ledger, VIEW_W);
  if (game.screen === 'trade' && game.tradePort) {
    drawTradePanel(ctx, game.tradePort, ledger, VIEW_W, VIEW_H);
  }
  drawScreens(ctx, game.screen, ledger, VIEW_W, VIEW_H);
}

// Expose the live wind speed for the HUD hint line.
export function windKnots() {
  return Math.round(windSpeed(wind));
}
