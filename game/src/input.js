// Input: mouse (drag to place, grab to fling, click to spawn) and keyboard
// (hotkeys, Space = Break Test, R = reset, U = undo, M = mode, arrows = drive).
// Pointer positions are converted into logical 1280x720 field coordinates.
import { FIELD, PLAY_TOP, TOOLBAR_HEIGHT } from './config.js';
import { toolByKey } from './tools.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BREAK = 4;
export const ACTION_RESET = 8;
export const ACTION_UNDO = 16;
export const ACTION_MODE = 32;

export function createInput(canvas) {
  const input = {
    mouseX: 0, mouseY: 0,
    down: false, downX: 0, downY: 0,
    moved: false,
    actions: 0,
    keys: new Set(),
    toolKey: null,
    wheel: 0,
  };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.downX = p.x;
    input.downY = p.y;
    input.down = true;
    input.moved = false;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    if (input.down && Math.hypot(p.x - input.downX, p.y - input.downY) > 6) input.moved = true;
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('pointerup', (event) => {
    const p = toField(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.down = false;
  });
  canvas.addEventListener('wheel', (event) => {
    input.wheel += event.deltaY > 0 ? 1 : -1;
    event.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    input.keys.add(key.toLowerCase());
    const tool = toolByKey(key);
    if (tool) input.toolKey = tool.id;
    if (key === ' ') { input.actions |= ACTION_BREAK; event.preventDefault(); }
    if (key === 'Enter') input.actions |= ACTION_CONFIRM;
    if (key === 'Escape' || key.toLowerCase() === 'p') input.actions |= ACTION_PAUSE;
    if (key.toLowerCase() === 'r') input.actions |= ACTION_RESET;
    if (key.toLowerCase() === 'u') input.actions |= ACTION_UNDO;
    if (key.toLowerCase() === 'm') input.actions |= ACTION_MODE;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });

  return input;
}

/** Take and clear the queued one-shot actions. */
export function takeActions(input) {
  const actions = input.actions;
  input.actions = 0;
  return actions;
}

/** Take and clear a tool hotkey press. */
export function takeToolKey(input) {
  const tool = input.toolKey;
  input.toolKey = null;
  return tool;
}

/** Is the pointer inside the toolbar strip at the bottom? */
export function pointerInToolbar(input) {
  return input.mouseY > FIELD.height - TOOLBAR_HEIGHT;
}

/** Is the pointer inside the top HUD strip? */
export function pointerInHud(input) {
  return input.mouseY < PLAY_TOP;
}

/** Horizontal drive input: -1, 0 or 1 from the arrow keys. */
export function driveDirection(input) {
  if (input.keys.has('arrowleft') || input.keys.has('a')) return -1;
  if (input.keys.has('arrowright') || input.keys.has('d')) return 1;
  return 0;
}

/** Is a named key currently held down? */
export function isKeyDown(input, key) {
  return input.keys.has(String(key).toLowerCase());
}
