// shots.js — one job: the screenshot scenes. ?shot=1, 2 or 3 freezes the game
// in a posed state — a real render of the game's own code, with the ship
// under sail, an enemy on the horizon and the cannon arc on the water.

export function shotParam() {
  const m = /[?&]shot=([123])/.exec(window.location.search || '');
  return m ? Number(m[1]) : 0;
}

// Pose the world for a screenshot. Called once at boot when ?shot= is set.
// The game keeps rendering (swell, flag, smoke) but the action is frozen.
export function poseShot(game, n) {
  const { ship, enemies, guns, wind, world } = game;
  if (n === 1) {
    // Cover: the Gull under full sail on the charted sea, an enemy sail on
    // the horizon, a cannon arc drawn on the water, panels up.
    game.screen = 'play';
    game.ledger.message = 'The Black Gull sets sail — mind the wind, mind the hold, mind the guns.';
    game.ledger.messageTimer = 10;
    ship.x = 1500;
    ship.y = 1350;
    ship.heading = -0.5;
    ship.sail = 1;
    ship.speed = 62;
    wind.direction = -0.9;
    wind.strength = 10;
    const e = enemies[0];
    e.x = ship.x - 420;
    e.y = ship.y - 220;
    e.heading = Math.PI - 0.4;
    e.speed = 40;
    const e2 = enemies[1];
    e2.x = ship.x + 520;
    e2.y = ship.y + 260;
    e2.heading = 0.3;
    e2.speed = 34;
    guns.aimSide = 1;
    guns.aimPulse = 10;
  } else if (n === 2) {
    // Mid-battle: broadside arc, balls in flight, splashes, smoke, low hull.
    game.screen = 'play';
    ship.x = 1900;
    ship.y = 1450;
    ship.heading = -1.2;
    ship.sail = 0.85;
    ship.speed = 55;
    ship.hull = 62;
    wind.direction = -0.6;
    wind.strength = 11;
    const e = enemies[0];
    e.x = ship.x + 250;
    e.y = ship.y + 60;
    e.heading = Math.PI + 0.5;
    e.speed = 45;
    e.hull = 34;
    e.flash = 0.3;
    guns.aimSide = 1;
    guns.aimPulse = 10;
    guns.balls.push(
      { x: ship.x + 60, y: ship.y + 90, vx: 380, vy: 300, life: 0.45, from: 'player' },
      { x: ship.x + 90, y: ship.y + 70, vx: 380, vy: 300, life: 0.35, from: 'player' },
      { x: ship.x + 40, y: ship.y + 110, vx: 380, vy: 300, life: 0.55, from: 'player' },
    );
    guns.smokes.push({ x: ship.x + 20, y: ship.y + 30, r: 14, life: 10 });
    guns.splashes.push({ x: ship.x + 260, y: ship.y + 190, r: 12, life: 10 });
    game.ledger.gold = 214;
    game.ledger.sunk = 2;
    game.ledger.cargo = { rum: 9, spice: 7, silk: 3 };
    game.ledger.crew = 18;
  } else if (n === 3) {
    // At port: the trade panel open, the Gull anchored off Port Gullrest,
    // treasure X on the chart nearby.
    game.screen = 'trade';
    // Frame the shot by hand: the port on the left, the Gull at anchor
    // bottom-right, a rival sail top-center.
    game.camOverride = { x: 170, y: 260 };
    ship.x = 1170;
    ship.y = 860;
    ship.heading = 0.4;
    ship.sail = 0.25;
    ship.speed = 0;
    wind.direction = -2.2;
    wind.strength = 7;
    game.tradePort = world.islands[0];
    game.ledger.gold = 186;
    game.ledger.cargo = { rum: 12, spice: 4, silk: 2 };
    game.ledger.crew = 15;
    const e = enemies[2];
    e.x = 1000;
    e.y = 420;
    e.heading = Math.PI * 0.9;
    e.speed = 30;
  }
  game.frozen = true;
}
