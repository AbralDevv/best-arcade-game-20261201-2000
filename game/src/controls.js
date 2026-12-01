// Same-frame keyboard and pointer controls: WASD/Arrows or mouse steer the kite seamlessly,
// Space/Shift/Click trigger Snap-Shear, R triggers instant restart, P/Esc pauses, M toggles sound.
import { STAGE } from './constants.js';

export const CMD_CONFIRM = 1;
export const CMD_SNAP = 2;
export const CMD_RESTART = 4;
export const CMD_PAUSE = 8;
export const CMD_MUTE = 16;

const KEY_LEFT = new Set(['ArrowLeft', 'KeyA']);
const KEY_RIGHT = new Set(['ArrowRight', 'KeyD']);
const KEY_UP = new Set(['ArrowUp', 'KeyW']);
const KEY_DOWN = new Set(['ArrowDown', 'KeyS']);
const KEY_SNAP = new Set(['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyZ']);
const KEY_CONFIRM = new Set(['Space', 'Enter']);
const KEY_RESTART = new Set(['KeyR']);
const KEY_PAUSE = new Set(['KeyP', 'Escape']);
const KEY_MUTE = new Set(['KeyM']);

export function createControls(canvas, toStagePoint) {
  const held = { left: false, right: false, up: false, down: false };
  const pointer = { active: false, x: STAGE.width * 0.5, y: STAGE.height * 0.5 };
  let commands = 0;

  function updatePointer(clientX, clientY) {
    const pt = toStagePoint(clientX, clientY);
    if (!pt) return;
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.active = true;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    let handled = false;
    if (KEY_LEFT.has(code)) {
      held.left = true;
      pointer.active = false;
      handled = true;
    } else if (KEY_RIGHT.has(code)) {
      held.right = true;
      pointer.active = false;
      handled = true;
    } else if (KEY_UP.has(code)) {
      held.up = true;
      pointer.active = false;
      handled = true;
    } else if (KEY_DOWN.has(code)) {
      held.down = true;
      pointer.active = false;
      handled = true;
    }

    if (KEY_SNAP.has(code)) {
      if (!event.repeat) commands |= CMD_SNAP;
      handled = true;
    }
    if (KEY_CONFIRM.has(code)) {
      if (!event.repeat) commands |= CMD_CONFIRM;
      handled = true;
    }
    if (KEY_RESTART.has(code)) {
      if (!event.repeat) commands |= CMD_RESTART;
      handled = true;
    }
    if (KEY_PAUSE.has(code)) {
      if (!event.repeat) commands |= CMD_PAUSE;
      handled = true;
    }
    if (KEY_MUTE.has(code)) {
      if (!event.repeat) commands |= CMD_MUTE;
      handled = true;
    }
    if (handled) event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const code = event.code;
    if (KEY_LEFT.has(code)) held.left = false;
    else if (KEY_RIGHT.has(code)) held.right = false;
    else if (KEY_UP.has(code)) held.up = false;
    else if (KEY_DOWN.has(code)) held.down = false;
  });

  window.addEventListener('blur', () => {
    held.left = false;
    held.right = false;
    held.up = false;
    held.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    updatePointer(event.clientX, event.clientY);
  });

  canvas.addEventListener('pointerdown', (event) => {
    updatePointer(event.clientX, event.clientY);
    if (event.button === 0 || event.pointerType !== 'mouse') {
      commands |= CMD_SNAP | CMD_CONFIRM;
    }
  });

  return {
    sampleFrame() {
      const taken = commands;
      commands = 0;
      const moveX = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const moveY = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      return {
        moveX,
        moveY,
        pointerActive: pointer.active,
        pointerX: pointer.x,
        pointerY: pointer.y,
        snapPressed: (taken & CMD_SNAP) !== 0,
        commands: taken,
      };
    },
  };
}
