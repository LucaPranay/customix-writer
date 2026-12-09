// custom: helpers for a narrow window.
// 1. useBarMode tells the top bar how much it can show: all buttons ("full"),
//    Reader mode and favourite moved into the menu ("compact"), or only the
//    appearance and menu buttons ("tiny").
// 2. useMinimumWindowWidth keeps the window from being squeezed below what the
//    top bar needs: wider while the left sidebar is open, much narrower when it
//    is closed.
import { type RefObject, useEffect, useState } from "react";
import { useLocalStore } from "@/context/local-state";

export type BarMode = "full" | "compact" | "tiny";

/** Below this top bar width, Reader mode and favourite move into the menu. */
export const COMPACT_BAR_WIDTH = 380;
/** Below this top bar width, only the appearance and menu buttons stay. */
export const TINY_BAR_WIDTH = 280;
/** Narrowest top bar with the left sidebar open: arrows, a short title, brush, menu. */
export const MINIMUM_BAR_WIDTH = 300;
/** Narrowest top bar with the left sidebar closed: brush and menu. */
export const MINIMUM_BAR_WIDTH_TINY = 116;

export function useBarMode(ref: RefObject<HTMLElement | null>) {
  const [mode, setMode] = useState<BarMode>("full");
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      // contentRect leaves out the 8 px padding on both sides
      const width = entry.contentRect.width + 16;
      setMode(
        width < TINY_BAR_WIDTH
          ? "tiny"
          : width < COMPACT_BAR_WIDTH
            ? "compact"
            : "full",
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return mode;
}

/** @param extraTiny more room the top bar needs when the sidebar is closed */
export function useMinimumWindowWidth(extraTiny = 0) {
  const isSidebarCollapsed = useLocalStore((s) => s.isSidebarCollapsed);
  const sidebarWidth = useLocalStore((s) => s.sidebarWidth);
  useEffect(() => {
    // width of the Windows buttons (minimize, maximize, close) on the right
    const overlay = (
      navigator as unknown as {
        windowControlsOverlay?: {
          visible: boolean;
          getTitlebarAreaRect: () => DOMRect;
        };
      }
    ).windowControlsOverlay;
    const windowButtons = overlay?.visible
      ? Math.max(0, window.innerWidth - overlay.getTitlebarAreaRect().right)
      : 0;
    const sidebar = isSidebarCollapsed ? 0 : sidebarWidth + 1;
    const bar = isSidebarCollapsed
      ? MINIMUM_BAR_WIDTH_TINY + extraTiny
      : MINIMUM_BAR_WIDTH;
    window.api?.setMinWindowWidth?.(Math.round(windowButtons + sidebar + bar));
  }, [isSidebarCollapsed, sidebarWidth, extraTiny]);
}
