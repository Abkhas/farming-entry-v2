// TIDEFARM COVE — input: keyboard and mouse, turned into game intents.
// One job: read the player's keys and clicks. No rules, no drawing.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, consumed by main.js each frame.
  let mouse = { x: 0, y: 0, clicked: false, down: false };

  function keyName(e) {
    const k = e.key.toLowerCase();
    if (k === ' ') return 'space';
    return k;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) || k === 'space') {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
  });

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    mouse = { ...toGame(e), clicked: mouse.clicked, down: mouse.down };
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    mouse = { ...p, clicked: true, down: true };
  });
  window.addEventListener('mouseup', () => {
    mouse = { ...mouse, clicked: false, down: false };
  });

  return {
    down: (k) => keys.has(k),
    wasPressed: (k) => pressed.has(k),
    anyPressed: () => pressed.size > 0,
    consumeClick: () => {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.x, y: mouse.y };
    },
    mousePos: () => ({ x: mouse.x, y: mouse.y }),
    endFrame: () => pressed.clear(),
  };
}
