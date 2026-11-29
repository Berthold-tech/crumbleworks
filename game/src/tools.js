// The toolbar: twelve tools, their hotkeys, and what a click or drag of
// each one does in the yard. The renderer draws this list; input.js acts on it.
import { TOOL_LIST } from './config.js';

/** All tools, in toolbar order. */
export function listTools() {
  return TOOL_LIST;
}

/** Find a tool by its id; unknown ids fall back to Select. */
export function toolById(id) {
  return TOOL_LIST.find((t) => t.id === id) ?? TOOL_LIST[0];
}

/** Find a tool by the hotkey the player pressed. */
export function toolByKey(key) {
  const lower = String(key).toLowerCase();
  return TOOL_LIST.find((t) => t.key.toLowerCase() === lower) ?? null;
}

/** Tools that place a part with a click (no drag needed). */
export function isClickTool(id) {
  return ['wheel', 'ball', 'crate', 'balloon', 'bomb', 'wreck', 'eraser'].includes(id);
}

/** Tools that place a part by dragging from one point to another. */
export function isDragTool(id) {
  return ['beam', 'plank', 'rope'].includes(id);
}

/** Tools that act immediately, with no placement at all. */
export function isInstantTool(id) {
  return id === 'quake';
}

/** The one-line hint shown under the toolbar for the active tool. */
export function toolHint(id) {
  return toolById(id).hint;
}

/** The label painted on a toolbar button. */
export function toolLabel(id) {
  return toolById(id).label;
}

/** The toolbar position of a tool (0-based, left to right). */
export function toolIndex(id) {
  return TOOL_LIST.findIndex((t) => t.id === id);
}
