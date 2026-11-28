// Gobble Run — keyboard and mouse input. One job: turn raw device events
// into a single frame-friendly state the game loop reads.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    moveX: 0,
    moveY: 0,
    clickTarget: null, // {x, y} in canvas pixels, or null
    clicked: null, // last click position, consumed by the loop each frame
    pausedPressed: false,
    restartPressed: false,
    startPressed: false,
    mutePressed: false,
  };

  const KEY_ACTIONS = {
    KeyP: 'pausedPressed',
    Escape: 'pausedPressed',
    KeyR: 'restartPressed',
    Enter: 'startPressed',
    Space: 'startPressed',
    KeyM: 'mutePressed',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    const flag = KEY_ACTIONS[event.code];
    if (flag) {
      input[flag] = true;
      event.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    input.clicked = point;
    input.clickTarget = point;
  });

  // Recompute the WASD / arrow movement vector for this frame.
  input.pollMovement = function pollMovement() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      input.moveX = x / len;
      input.moveY = y / len;
    } else {
      input.moveX = 0;
      input.moveY = 0;
    }
  };

  // Clear one-shot flags after the loop has read them.
  input.consumeActions = function consumeActions() {
    input.pausedPressed = false;
    input.restartPressed = false;
    input.startPressed = false;
    input.mutePressed = false;
    input.clicked = null;
  };

  return input;
}
