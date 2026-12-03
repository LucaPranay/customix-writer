// custom: focus mode. Takes a picture of every screen, blurs and darkens it and
// shows it behind the Customix window, so only the window itself stays sharp.
// The picture is taken once when the mode is switched on, so what happens
// behind the window (a video, a clock) stands still until the mode is off.
// The mode ends when the window loses focus (for example with Alt+Tab), is
// minimised or closed, when the screens change, or on a click on the blur.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BrowserWindow, type Display, desktopCapturer, screen } from "electron";
import log from "electron-log";
import { WindowEvent } from "./types/window-events";

type Look = { blur: number; dim: number };

const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

let look: Look = { blur: 20, dim: 40 };
let overlays: BrowserWindow[] = [];
let owner: BrowserWindow | null = null;
let busy = false;
let active = false;
let startedAt = 0;
let folder = "";
let saved: { opacity: number; onTop: boolean } | null = null;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function cssFor({ blur, dim }: Look) {
  return `document.documentElement.style.setProperty('--b','${clamp(blur, 0, 80)}px');document.documentElement.style.setProperty('--d','${clamp(dim, 0, 95) / 100}');`;
}

function pageFor(image: string, current: Look) {
  return `<!doctype html><meta charset="utf-8"><title>Focus</title>
<style>
:root{--b:${clamp(current.blur, 0, 80)}px;--d:${clamp(current.dim, 0, 95) / 100}}
html,body{margin:0;height:100%;overflow:hidden;background:#000;cursor:default;user-select:none}
#p{position:fixed;inset:-6%;background:url("${image}") center/cover no-repeat;filter:blur(var(--b))}
#d{position:fixed;inset:0;background:#000;opacity:var(--d)}
</style><div id="p"></div><div id="d"></div>
<script>document.addEventListener('mousedown',()=>console.log('customix-focus-click'));</script>`;
}

function send(on: boolean) {
  if (owner && !owner.isDestroyed()) {
    owner.webContents.send(WindowEvent.FOCUS_MODE, on);
  }
}

export function stopFocusMode(reason = "switched off") {
  const wasActive = active;
  if (wasActive || overlays.length) log.info(`Focus mode stops: ${reason}`);
  active = false;
  for (const overlay of overlays) {
    if (!overlay.isDestroyed()) overlay.destroy();
  }
  overlays = [];
  if (folder) {
    try {
      rmSync(folder, { recursive: true, force: true });
    } catch {
      // a temporary folder that stays is harmless
    }
    folder = "";
  }
  if (owner && !owner.isDestroyed() && saved) {
    owner.setAlwaysOnTop(saved.onTop);
    owner.setOpacity(saved.opacity);
  }
  saved = null;
  if (wasActive) send(false);
}

/** Changes the blur and darkness; shown at once when the mode is on. */
export function setFocusLook(blur: number, dim: number) {
  look = { blur: clamp(blur, 0, 80), dim: clamp(dim, 0, 95) };
  for (const overlay of overlays) {
    if (!overlay.isDestroyed()) {
      overlay.webContents.executeJavaScript(cssFor(look)).catch(() => {});
    }
  }
}

function thumbFor(display: Display) {
  // half size is enough: the picture is blurred anyway
  return {
    width: Math.max(
      1,
      Math.round((display.size.width * display.scaleFactor) / 2),
    ),
    height: Math.max(
      1,
      Math.round((display.size.height * display.scaleFactor) / 2),
    ),
  };
}

export async function startFocusMode(win: BrowserWindow) {
  if (busy || active || win.isDestroyed()) return;
  busy = true;
  owner = win;
  log.info("Focus mode starts");
  try {
    const displays = screen.getAllDisplays();
    const size = thumbFor(displays[0]);
    saved = { opacity: win.getOpacity(), onTop: win.isAlwaysOnTop() };
    // the window is made invisible for a moment so it is not in the picture
    win.setOpacity(0);
    await sleep(160);
    const sources = await desktopCapturer.getSources({
      types: ["screen"],
      thumbnailSize: {
        width: Math.max(...displays.map((d) => thumbFor(d).width), size.width),
        height: Math.max(
          ...displays.map((d) => thumbFor(d).height),
          size.height,
        ),
      },
    });
    folder = join(tmpdir(), `customix-focus-${process.pid}-${Date.now()}`);
    mkdirSync(folder, { recursive: true });

    const ready: Promise<void>[] = [];
    displays.forEach((display, index) => {
      const source =
        sources.find((s) => s.display_id === String(display.id)) ??
        sources[index];
      if (!source || source.thumbnail.isEmpty()) return;
      const image = join(folder, `screen-${index}.jpg`);
      writeFileSync(image, source.thumbnail.toJPEG(70));
      const page = join(folder, `screen-${index}.html`);
      writeFileSync(page, pageFor(pathToFileURL(image).href, look));
      const overlay = new BrowserWindow({
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height,
        frame: false,
        thickFrame: false,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        focusable: false,
        skipTaskbar: true,
        hasShadow: false,
        show: false,
        backgroundColor: "#000000",
        webPreferences: { sandbox: true },
      });
      overlay.setMenu(null);
      overlay.setAlwaysOnTop(true, "screen-saver");
      overlay.webContents.on("console-message", (event) => {
        // the page reports a click on the blur like this
        const text = (event as unknown as { message?: string }).message;
        if (text === "customix-focus-click") stopFocusMode("click on the blur");
      });
      overlays.push(overlay);
      ready.push(
        new Promise((resolve) => {
          overlay.once("ready-to-show", () => {
            overlay.showInactive();
            resolve();
          });
        }),
      );
      overlay.loadFile(page).catch((error) => log.error(error));
    });
    if (!overlays.length) throw new Error("no screen picture");
    await Promise.race([Promise.all(ready), sleep(2500)]);

    active = true;
    startedAt = Date.now();
    // the app window goes back to normal and above the blur
    win.setAlwaysOnTop(true, "screen-saver");
    win.setOpacity(saved.opacity);
    if (win.isMinimized()) win.restore();
    win.show();
    win.moveTop();
    win.focus();
    send(true);
  } catch (error) {
    log.error("Focus mode could not start", error);
    stopFocusMode("could not start");
  } finally {
    busy = false;
  }
}

export async function setFocusMode(win: BrowserWindow, on: boolean) {
  if (on) await startFocusMode(win);
  else stopFocusMode();
}

/** Ends the mode when the window is left, minimised or closed, or the screens change. */
export function attachFocusMode(win: BrowserWindow) {
  owner = win;
  const off = (reason = "window left") => {
    // focus events right after the start belong to the start itself
    if (active && Date.now() - startedAt > 700) stopFocusMode(reason);
  };
  win.on("blur", () => off("window lost focus"));
  win.on("minimize", () => off("window minimised"));
  win.on("hide", () => off("window hidden"));
  win.on("closed", () => stopFocusMode("window closed"));
  screen.on("display-added", () => off("screen added"));
  screen.on("display-removed", () => off("screen removed"));
  screen.on("display-metrics-changed", () => off("screen changed"));
}
