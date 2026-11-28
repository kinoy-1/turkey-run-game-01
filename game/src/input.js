// Keyboard and mouse input. Jump, slide, dash, hide and the menu keys, plus click/tap
// equivalents so the game plays with a mouse alone. Actions are consumed once per frame.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_HIDE = 8;
export const ACTION_CONFIRM = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 64;

export function createInput(canvas) {
  let queued = 0;
  let heldJump = false;
  let heldSlide = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        event.preventDefault();
        heldJump = true;
        press(ACTION_JUMP | ACTION_CONFIRM);
        break;
      case 'ArrowDown':
      case 'KeyS':
        event.preventDefault();
        heldSlide = true;
        press(ACTION_SLIDE);
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyX':
        press(ACTION_DASH);
        break;
      case 'KeyH':
        press(ACTION_HIDE);
        break;
      case 'Enter':
        press(ACTION_CONFIRM);
        break;
      case 'KeyP':
      case 'Escape':
        press(ACTION_PAUSE);
        break;
      case 'KeyM':
        press(ACTION_MUTE);
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') heldJump = false;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') heldSlide = false;
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    // Bottom half of the screen jumps; top half dashes; a long press slides is handled by
    // the slide key, so a click on the lower third near the turkey slides instead.
    if (y > 0.72 && x < 0.5) press(ACTION_SLIDE);
    else if (y < 0.3) press(ACTION_DASH);
    else press(ACTION_JUMP | ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Actions pressed since the last call; clears the queue. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    jumpHeld() {
      return heldJump;
    },
    slideHeld() {
      return heldSlide;
    },
  };
}
