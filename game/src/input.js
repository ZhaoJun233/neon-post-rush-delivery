import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';

export function createInputState() {
  return {
    keys: new Set(),
    pointerX: CANVAS_WIDTH * 0.5,
    pointerY: CANVAS_HEIGHT * 0.5,
    pointerActive: false,
    dashQueued: false,
    dashTowardPointer: false,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
  };
}

export function bindInputListeners(canvas, input, onUserGesture) {
  const preventKeys = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
  ]);

  function handleKeyDown(event) {
    if (preventKeys.has(event.code)) {
      event.preventDefault();
    }
    if (onUserGesture) onUserGesture();

    if (!event.repeat) {
      if (event.code === 'Space') {
        input.dashQueued = true;
        input.dashTowardPointer = false;
      }
      if (event.code === 'Enter') {
        input.startPressed = true;
        input.restartPressed = true;
      }
      if (event.code === 'KeyR') {
        input.restartPressed = true;
      }
      if (event.code === 'KeyP' || event.code === 'Escape') {
        input.pausePressed = true;
      }
      if (event.code === 'KeyM') {
        input.mutePressed = true;
      }
    }

    input.keys.add(event.code);
  }

  function handleKeyUp(event) {
    input.keys.delete(event.code);
  }

  function updatePointerCoords(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    input.pointerX = ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    input.pointerY = ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
    input.pointerActive = true;
  }

  function handlePointerDown(event) {
    if (event.button !== 0) return;
    if (onUserGesture) onUserGesture();
    updatePointerCoords(event);
    input.startPressed = true;
    input.dashQueued = true;
    input.dashTowardPointer = true;
  }

  function handleBlur() {
    input.keys.clear();
  }

  window.addEventListener('keydown', handleKeyDown, { passive: false });
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  canvas.addEventListener('mousemove', updatePointerCoords);
  canvas.addEventListener('mousedown', handlePointerDown);

  return function unbindInputListeners() {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    canvas.removeEventListener('mousemove', updatePointerCoords);
    canvas.removeEventListener('mousedown', handlePointerDown);
  };
}

export function getMoveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) x -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) x += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) y -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) y += 1;
  const len = Math.hypot(x, y);
  if (len > 0) {
    x /= len;
    y /= len;
  }
  return { x, y, active: len > 0 };
}

export function consumeDashTrigger(input) {
  if (!input.dashQueued) {
    return { triggered: false, towardPointer: false };
  }
  const towardPointer = input.dashTowardPointer;
  input.dashQueued = false;
  input.dashTowardPointer = false;
  return { triggered: true, towardPointer };
}

export function clearFrameActions(input) {
  input.startPressed = false;
  input.restartPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.dashQueued = false;
  input.dashTowardPointer = false;
}
