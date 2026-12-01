// custom: helpers for a narrow window.
// 1. useCompactWidth tells the top bar when it is too narrow for all buttons.
// 2. useMinimumWindowWidth keeps the window from being squeezed below what the
//    top bar needs: wider while the left sidebar is open, narrower when it is
//    closed.
import { type RefObject, useEffect, useState } from "react";
import { useLocalStore } from "@/context/local-state";

/** Below this top bar width, Reader mode and favourite move into the menu. */
export const COMPACT_BAR_WIDTH = 380;
/** The narrowest top bar that still fits: arrows, a short title, brush and menu. */
export const MINIMUM_BAR_WIDTH = 300;

export function useCompactWidth(ref: RefObject<HTMLElement | null>) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width + 16 < COMPACT_BAR_WIDTH);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return compact;
}

export function useMinimumWindowWidth() {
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
    const minimum = Math.round(windowButtons + sidebar + MINIMUM_BAR_WIDTH);
    window.api?.setMinWindowWidth?.(minimum);
  }, [isSidebarCollapsed, sidebarWidth]);
}
