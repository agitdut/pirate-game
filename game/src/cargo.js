// cargo.js — one job: the ledger — crew, cargo and gold, and the trade
// between them: cargo slows the hull, crew fires the guns, rum feeds the crew.

export const GOODS = ['rum', 'spice', 'silk'];
export const GOOD_NAME = { rum: 'Rum', spice: 'Spice', silk: 'Silk' };
// A crate's weight in speed: 1.0 = empty hold, 0.55 = full to the gunwales.
export const CARGO_CAPACITY = 40;

export function makeLedger() {
  return {
    gold: 40,
    crew: 12,
    maxCrew: 24,
    cargo: { rum: 6, spice: 2, silk: 0 },
    day: 1,
    dayTimer: 0,
    sunk: 0,
    message: '',
    messageTimer: 0,
  };
}

export function cargoWeight(ledger) {
  return GOODS.reduce((sum, g) => sum + (ledger.cargo[g] || 0), 0);
}

// Speed factor from the hold: every crate costs a little way.
export function speedFactor(ledger) {
  return 1 - (cargoWeight(ledger) / CARGO_CAPACITY) * 0.45;
}

// Reload time from the crew: a full crew fires in 1.4s, a skeleton crew in 3s.
export function reloadTime(ledger) {
  const ratio = ledger.crew / ledger.maxCrew;
  return 3.0 - ratio * 1.6;
}

export function setMessage(ledger, text) {
  ledger.message = text;
  ledger.messageTimer = 4;
}

// A day passes: the crew drinks a barrel of rum each, or grumbles.
export function updateLedger(ledger, dt) {
  ledger.dayTimer += dt;
  if (ledger.messageTimer > 0) ledger.messageTimer -= dt;
  if (ledger.dayTimer >= 45) {
    ledger.dayTimer = 0;
    ledger.day += 1;
    const need = Math.ceil(ledger.crew / 6);
    if ((ledger.cargo.rum || 0) >= need) {
      ledger.cargo.rum -= need;
      setMessage(ledger, `Day ${ledger.day}: the crew drank ${need} rum and sang.`);
    } else {
      ledger.crew = Math.max(4, ledger.crew - 2);
      setMessage(ledger, `Day ${ledger.day}: no rum! Two hands jumped ship.`);
    }
  }
}

// Buy one crate at a port. Returns false when the hold is full or gold short.
export function buyGood(ledger, port, good) {
  const price = port.prices[good];
  if (price === undefined) return false;
  if (cargoWeight(ledger) >= CARGO_CAPACITY) {
    setMessage(ledger, 'The hold is full — sell or jettison cargo first.');
    return false;
  }
  if (ledger.gold < price) {
    setMessage(ledger, `Not enough gold for ${GOOD_NAME[good]} (${price}g).`);
    return false;
  }
  ledger.gold -= price;
  ledger.cargo[good] = (ledger.cargo[good] || 0) + 1;
  return true;
}

export function sellGood(ledger, port, good) {
  if ((ledger.cargo[good] || 0) <= 0) return false;
  const price = Math.max(2, Math.round(port.prices[good] * 1.5));
  ledger.cargo[good] -= 1;
  ledger.gold += price;
  setMessage(ledger, `Sold a crate of ${GOOD_NAME[good]} for ${price} gold.`);
  return true;
}

export function hireCrew(ledger, cost = 12) {
  if (ledger.crew >= ledger.maxCrew) {
    setMessage(ledger, 'No berth left — the crew is full.');
    return false;
  }
  if (ledger.gold < cost) {
    setMessage(ledger, `A hand costs ${cost} gold.`);
    return false;
  }
  ledger.gold -= cost;
  ledger.crew += 1;
  setMessage(ledger, 'A new hand signs on. The guns will fire quicker.');
  return true;
}

export function repairHull(ledger, ship, cost = 10) {
  if (ship.hull >= ship.maxHull) {
    setMessage(ledger, 'The hull is already sound.');
    return false;
  }
  if (ledger.gold < cost) {
    setMessage(ledger, `Repairs cost ${cost} gold.`);
    return false;
  }
  ledger.gold -= cost;
  ship.hull = ship.maxHull;
  setMessage(ledger, 'Shipwrights caulk the hull. She is sound again.');
  return true;
}

export function jettisonCargo(ledger) {
  for (const g of GOODS) {
    if ((ledger.cargo[g] || 0) > 0) {
      ledger.cargo[g] -= 1;
      setMessage(ledger, `Jettisoned a crate of ${GOOD_NAME[g]} — she flies lighter.`);
      return true;
    }
  }
  setMessage(ledger, 'The hold is empty — nothing to jettison.');
  return false;
}
