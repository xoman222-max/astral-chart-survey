// Astral Chart — input: keyboard + mouse, one shared object.
// Keys: W/Up thrust, A/D or Left/Right steer, Space brake, E scan pulse,
// M star map, H hangar, P pause, Esc back, Enter confirm, 1-4 ships.
export function createInput(canvas) {
  const input = {
    up: false, left: false, right: false, brake: false,
    scanPulse: false, mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
    keys: {}, pressedSet: new Set(),
  };
  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    input.keys[e.code] = true;
    if (!e.repeat) input.pressedSet.add(e.code); // edge queue: a quick tap survives until the next frame reads it
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = true;
    if (e.code === 'KeyE') input.scanPulse = true;
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left; input.mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clickX = e.clientX - r.left; input.clickY = e.clientY - r.top;
    input.clicked = true;
  });
  return input;
}

export function pressed(input, code) {
  if (input.pressedSet.has(code)) { input.pressedSet.delete(code); return true; }
  return false;
}

export function takeClick(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  return { x: input.clickX, y: input.clickY };
}
