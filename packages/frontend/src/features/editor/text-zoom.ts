// custom: text-only zoom. Ctrl +, Ctrl -, Ctrl 0 and Ctrl + mouse wheel change
// the size of the note text (and the note title) only. The rest of the window
// (sidebar, menus, buttons) keeps its size. The level is a percentage that is
// published as the CSS variable --dw-text-zoom and remembered between starts.
import { useSyncExternalStore } from "react";

export const TEXT_ZOOM_MIN = 50;
export const TEXT_ZOOM_MAX = 300;
export const TEXT_ZOOM_STEP = 10;
export const TEXT_ZOOM_DEFAULT = 100;

const STORAGE_KEY = "dw-text-zoom";

const clamp = (value: number) =>
  Math.min(TEXT_ZOOM_MAX, Math.max(TEXT_ZOOM_MIN, Math.round(value)));

function load(): number {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(saved) && saved > 0
      ? clamp(saved)
      : TEXT_ZOOM_DEFAULT;
  } catch {
    return TEXT_ZOOM_DEFAULT;
  }
}

let percent = load();
const listeners = new Set<() => void>();

function apply() {
  document.documentElement.style.setProperty(
    "--dw-text-zoom",
    String(percent / 100),
  );
}

export function getTextZoom() {
  return percent;
}

export function setTextZoom(value: number) {
  const next = clamp(value);
  if (next === percent) return;
  percent = next;
  apply();
  try {
    localStorage.setItem(STORAGE_KEY, String(percent));
  } catch {
    // not remembered, still works for this session
  }
  for (const listener of listeners) listener();
  // the note title box re-measures its height when the window is resized
  requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
}

export const zoomTextIn = () => setTextZoom(percent + TEXT_ZOOM_STEP);
export const zoomTextOut = () => setTextZoom(percent - TEXT_ZOOM_STEP);
export const resetTextZoom = () => setTextZoom(TEXT_ZOOM_DEFAULT);

/** For the slider in the "Customize page appearance" menu. */
export function useTextZoom() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => percent,
  );
}

function onKeyDown(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const zoomIn = e.code === "Equal" || e.code === "NumpadAdd" || e.key === "+";
  const zoomOut = e.code === "Minus" || e.code === "NumpadSubtract";
  // Ctrl+Shift+0 is "turn into text" in the editor, so it is left alone
  const reset = (e.code === "Digit0" || e.code === "Numpad0") && !e.shiftKey;
  if (!zoomIn && !zoomOut && !reset) return;
  e.preventDefault();
  if (reset) resetTextZoom();
  else if (zoomIn) zoomTextIn();
  else zoomTextOut();
}

function onWheel(e: WheelEvent) {
  if (!(e.ctrlKey || e.metaKey)) return;
  // stops the built-in zoom, which would scale the whole window
  e.preventDefault();
  if (e.deltaY < 0) zoomTextIn();
  else if (e.deltaY > 0) zoomTextOut();
}

apply();
window.addEventListener("keydown", onKeyDown, true);
window.addEventListener("wheel", onWheel, { passive: false, capture: true });
