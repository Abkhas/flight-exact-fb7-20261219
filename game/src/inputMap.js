// Keyboard and mouse input. Keys are read as held state for flight and as edge presses
// for decisions, view changes and menu actions. Mouse drag on the throttle slot sets throttle.

import { VIEW, clamp } from './config.js';

const PREVENT = new Set([
  'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD',
  'KeyR', 'KeyF', 'KeyC', 'KeyG', 'KeyL', 'KeyB', 'KeyM', 'KeyP', 'KeyN', 'KeyT', 'Enter', 'Escape',
  'Digit1', 'Digit2', 'Digit3',
]);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const clicks = [];
  const pointer = { x: -1, y: -1, down: false, draggingThrottle: false, throttleAbs: undefined };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    return { x, y };
  }

  function throttleFromPointer(p) {
    if (p.x < 770 || p.x > 1014 || p.y < 524 || p.y > 616) return undefined;
    return clamp(((p.x - 790) / 200) * 100, 0, 100);
  }

  function onKeyDown(event) {
    if (PREVENT.has(event.code)) event.preventDefault();
    if (!down.has(event.code)) pressed.add(event.code);
    down.add(event.code);
  }

  function onKeyUp(event) {
    if (PREVENT.has(event.code)) event.preventDefault();
    down.delete(event.code);
  }

  function onPointerDown(event) {
    const p = toCanvas(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    const throttle = throttleFromPointer(p);
    if (throttle !== undefined) {
      pointer.draggingThrottle = true;
      pointer.throttleAbs = throttle;
    } else {
      clicks.push({ x: p.x, y: p.y, button: event.button });
    }
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    }
  }

  function onPointerMove(event) {
    const p = toCanvas(event);
    pointer.x = p.x;
    pointer.y = p.y;
    if (pointer.draggingThrottle) pointer.throttleAbs = throttleFromPointer(p);
  }

  function onPointerUp(event) {
    pointer.down = false;
    pointer.draggingThrottle = false;
    pointer.throttleAbs = undefined;
    if (canvas.releasePointerCapture) {
      try { canvas.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
    }
  }

  function onBlur() {
    down.clear();
    pointer.down = false;
    pointer.draggingThrottle = false;
    pointer.throttleAbs = undefined;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', onBlur);

  function isDown(code) {
    return down.has(code);
  }

  function consumePress(code) {
    if (!pressed.has(code)) return false;
    pressed.delete(code);
    return true;
  }

  function consumeAny(codes) {
    for (const code of codes) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return code;
      }
    }
    return null;
  }

  function takeClick() {
    return clicks.shift() ?? null;
  }

  function peekClicks() {
    return clicks;
  }

  function flightInput() {
    return {
      pitchUp: down.has('KeyW'),
      pitchDown: down.has('KeyS'),
      rollLeft: down.has('KeyA'),
      rollRight: down.has('KeyD'),
      throttleUp: down.has('KeyR'),
      throttleDown: down.has('KeyF'),
      action: pressed.has('Space'),
      confirm: pressed.has('Enter'),
      throttleAbs: pointer.draggingThrottle ? pointer.throttleAbs : undefined,
    };
  }

  function endFrame() {
    pressed.clear();
  }

  function reset() {
    down.clear();
    pressed.clear();
    clicks.length = 0;
    pointer.down = false;
    pointer.draggingThrottle = false;
    pointer.throttleAbs = undefined;
  }

  return {
    isDown, consumePress, consumeAny, takeClick, peekClicks, flightInput, endFrame, reset, pointer,
  };
}
