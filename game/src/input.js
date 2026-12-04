// input.js — keyboard and mouse, and nothing else. One job: turn the
// player's hands into a single input state the ship can read.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    scanPressed: false, // edge: set true on keydown, consumed by the loop
    click: null, // {x, y} in canvas pixels, consumed by the loop
    clickWorld: null, // {x, y} in world units, consumed by the loop
    paused: false,
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function bindInput(input, canvas, toWorld) {
  window.addEventListener('keydown', (e) => {
    input.anyKey = true;
    if (e.code === 'KeyE' || e.code === 'Space') {
      if (!e.repeat) input.scanPressed = true;
      e.preventDefault();
    }
    if (e.code === 'KeyP') input.paused = !input.paused;
    const dir = KEYMAP[e.code];
    if (dir) { input[dir] = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    input.click = { x, y };
    input.clickWorld = toWorld(x, y);
    input.anyKey = true;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
}
