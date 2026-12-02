import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  DarkwriteUserSettings,
  NativeContextMenuData,
} from "@darkwrite/common";
import type { BrowserWindowConstructorOptions } from "electron";
import { isDev } from "./lib/dev";
import metadata from "./metadata.json";
import { WindowEvent } from "./types/window-events";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function getTitlebarStyle(prefs: DarkwriteUserSettings) {
  if (prefs.appearance.useSystemWindowFrame) {
    return "default";
  } else {
    if (process.platform === "darwin") return "hiddenInset";
    return "hidden";
  }
}

export function constructWindow(
  prefs: DarkwriteUserSettings,
  backgroundColor: string = "#000",
): BrowserWindowConstructorOptions {
  const titleBarStyle = getTitlebarStyle(prefs);
  return {
    webPreferences: {
      preload: join(__dirname, metadata.preloadScriptPath),
      devTools: true,
    },
    icon: isDev() ? join(__dirname, metadata.icons.development) : undefined,
    titleBarStyle,
    trafficLightPosition: {
      x: 15,
      y: 15,
    },
    ...(process.platform !== "darwin"
      ? {
          titleBarOverlay:
            titleBarStyle === "hidden"
              ? metadata.windowDefaults.titleBarOverlay
              : undefined,
        }
      : {}),
    autoHideMenuBar: true,
    // TODO: Persist window size
    width: metadata.windowDefaults.width,
    height: metadata.windowDefaults.height,
    backgroundColor,
  };
}

export function setupWindowEvents(window: Electron.BrowserWindow) {
  window.on("enter-full-screen", () => {
    window.webContents.send(WindowEvent.ENTER_FULLSCREEN);
  });

  window.on("leave-full-screen", () => {
    window.webContents.send(WindowEvent.EXIT_FULLSCREEN);
  });

  // custom: zoom with Ctrl + / Ctrl - / Ctrl 0 (also the number pad keys).
  // The built-in View menu only listens to Ctrl+Shift+= for zooming in.
  window.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || !(input.control || input.meta)) return;
    if (input.alt) return;
    const contents = window.webContents;
    // custom: Ctrl+[ goes back and Ctrl+] goes forward, like in Notion
    const bracketBack = input.code === "BracketLeft" || input.key === "[";
    const bracketForward = input.code === "BracketRight" || input.key === "]";
    if (!input.shift && (bracketBack || bracketForward)) {
      event.preventDefault();
      if (bracketBack) contents.navigationHistory.goBack();
      else contents.navigationHistory.goForward();
      return;
    }
    const zoomIn =
      ["Equal", "NumpadAdd"].includes(input.code) || input.key === "+";
    const zoomOut =
      ["Minus", "NumpadSubtract"].includes(input.code) || input.key === "-";
    // Ctrl+Shift+0 is Notion's "turn into text", so it is left to the editor
    const reset = ["Digit0", "Numpad0"].includes(input.code) && !input.shift;
    if (!zoomIn && !zoomOut && !reset) return;
    event.preventDefault();
    const level = contents.getZoomLevel();
    if (reset) contents.setZoomLevel(0);
    else if (zoomIn) contents.setZoomLevel(Math.min(level + 0.5, 5));
    else contents.setZoomLevel(Math.max(level - 0.5, -5));
  });

  window.webContents.on("context-menu", (_event, params) => {
    const data: NativeContextMenuData = {
      editable: params.isEditable,
      editActions: {
        cut: params.editFlags.canCut,
        copy: params.editFlags.canCopy,
        paste: params.editFlags.canPaste,
        pasteWithoutFormatting: params.editFlags.canPaste,
        selectAll: params.editFlags.canSelectAll,
        delete: params.editFlags.canDelete,
      },
      x: params.x,
      y: params.y,
      spellingSuggestions: params.dictionarySuggestions,
    };

    window.webContents.send(WindowEvent.CONTEXT_MENU, data);
  });
}
