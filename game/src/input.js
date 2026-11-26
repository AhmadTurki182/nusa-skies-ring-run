// Keyboard and mouse input for Nusa Skies: Ring Run.
// Held keys steer the jet every frame; one-shot presses (start, restart, pause)
// are queued as flags and taken once, so a press between frames is never lost
// or counted twice. The mouse steers too: its position relative to the canvas
// centre becomes a gentle pitch and bank target.
export const ACTION_START = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FLARE = 4;

const CLIMB_KEYS = new Set(['ArrowUp', 'KeyW']);
const DESCEND_KEYS = new Set(['ArrowDown', 'KeyS']);
const BANK_LEFT_KEYS = new Set(['ArrowLeft', 'KeyA', 'KeyQ']);
const BANK_RIGHT_KEYS = new Set(['ArrowRight', 'KeyD', 'KeyE']);
const THROTTLE_UP_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'Equal', 'NumpadAdd']);
const THROTTLE_DOWN_KEYS = new Set(['ControlLeft', 'ControlRight', 'Minus', 'NumpadSubtract']);
const START_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createFlightInput(canvas) {
  let climbHeld = false;
  let descendHeld = false;
  let bankLeftHeld = false;
  let bankRightHeld = false;
  let throttleUpHeld = false;
  let throttleDownHeld = false;
  let queuedActions = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let mouseActive = false;

  function onKeyDown(event) {
    if (CLIMB_KEYS.has(event.code)) climbHeld = true;
    else if (DESCEND_KEYS.has(event.code)) descendHeld = true;
    else if (BANK_LEFT_KEYS.has(event.code)) bankLeftHeld = true;
    else if (BANK_RIGHT_KEYS.has(event.code)) bankRightHeld = true;
    else if (THROTTLE_UP_KEYS.has(event.code)) throttleUpHeld = true;
    else if (THROTTLE_DOWN_KEYS.has(event.code)) throttleDownHeld = true;
    else if (START_KEYS.has(event.code)) {
      if (!event.repeat) queuedActions |= ACTION_START;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) queuedActions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  }

  function onKeyUp(event) {
    if (CLIMB_KEYS.has(event.code)) climbHeld = false;
    else if (DESCEND_KEYS.has(event.code)) descendHeld = false;
    else if (BANK_LEFT_KEYS.has(event.code)) bankLeftHeld = false;
    else if (BANK_RIGHT_KEYS.has(event.code)) bankRightHeld = false;
    else if (THROTTLE_UP_KEYS.has(event.code)) throttleUpHeld = false;
    else if (THROTTLE_DOWN_KEYS.has(event.code)) throttleDownHeld = false;
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) / rect.width;
    mouseY = (event.clientY - rect.top) / rect.height;
    mouseActive = true;
  }

  function onPointerDown() {
    queuedActions |= ACTION_START;
  }

  function onBlur() {
    climbHeld = false;
    descendHeld = false;
    bankLeftHeld = false;
    bankRightHeld = false;
    throttleUpHeld = false;
    throttleDownHeld = false;
    mouseActive = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // -1 to climb, +1 to descend, 0 for level flight.
    pitchInput() {
      if (climbHeld && !descendHeld) return -1;
      if (descendHeld && !climbHeld) return 1;
      if (mouseActive) return (mouseY - 0.5) * 2;
      return 0;
    },
    // -1 to bank left, +1 to bank right, 0 for wings level.
    bankInput() {
      if (bankLeftHeld && !bankRightHeld) return -1;
      if (bankRightHeld && !bankLeftHeld) return 1;
      if (mouseActive) return (mouseX - 0.5) * 2;
      return 0;
    },
    // -1 to ease the throttle back, +1 to push it forward.
    throttleInput() {
      return (throttleUpHeld ? 1 : 0) - (throttleDownHeld ? 1 : 0);
    },
    takeActions() {
      const taken = queuedActions;
      queuedActions = 0;
      return taken;
    },
    stopMouseSteering() {
      mouseActive = false;
    },
  };
}
