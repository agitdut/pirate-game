// input.js — one job: reading the player's hands — keyboard and mouse, and
// turning them into one small state the ship and the guns can read.

export function makeInput() {
  return {
    keys: new Set(),
    turn: 0, // -1 port, +1 starboard
    trim: 0, // -1 shorten sail, +1 more canvas
    firePort: false,
    fireStarboard: false,
    fireBoth: false,
    interact: false,
    click: null, // {x, y} in screen pixels, consumed by the loop
    anyKey: false,
    pressed: new Set(), // keys pressed since last read, edge-triggered
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.keys.add(e.key.toLowerCase());
    input.pressed.add(e.key.toLowerCase());
    input.anyKey = true;
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.toLowerCase());
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    input.anyKey = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Read the held keys into turn/trim/fire flags. Call once per frame.
export function pollInput(input) {
  const k = input.keys;
  const left = k.has('a') || k.has('arrowleft');
  const right = k.has('d') || k.has('arrowright');
  input.turn = (right ? 1 : 0) - (left ? 1 : 0);
  const up = k.has('w') || k.has('arrowup');
  const down = k.has('s') || k.has('arrowdown');
  input.trim = (up ? 1 : 0) - (down ? 1 : 0);
  input.firePort = k.has('q');
  input.fireStarboard = k.has('e');
  input.fireBoth = k.has(' ');
  input.interact = consume(input, 'f');
}

// Edge-triggered read: true once per physical press.
export function consume(input, key) {
  if (input.pressed.has(key)) {
    input.pressed.delete(key);
    return true;
  }
  return false;
}

export function clearPressed(input) {
  input.pressed.clear();
  input.anyKey = false;
}
