import { app, BrowserWindow, dialog } from "electron";
import { findMarkdownArg, setPendingFile } from "./external-file/pending-file";
import { init } from "./init";
import { pathConfig } from "./metadata.json";
import { migrateFromOldName } from "./rename-migration";
import { WindowEvent } from "./types/window-events";

// custom: bring the notes over from the old name (Customix Writer), before
// anything opens them. If that fails, stop: an empty program would look as if
// the notes were gone.
if (app.isPackaged && !process.env.DARKWRITE_ROOT_OVERRIDE) {
  try {
    migrateFromOldName(app.getPath("userData"), pathConfig.dir.data.production);
  } catch (error) {
    dialog.showErrorBox(
      "Flowy Writer could not copy your notes",
      `Your notes are untouched in the "Customix Writer" folder.\n${String(error)}`,
    );
    app.exit(1);
  }
}

// custom: "Open with" in Windows starts the program with the file as argument
const openedFile = findMarkdownArg(process.argv, process.cwd());

const lock = app.requestSingleInstanceLock({ file: openedFile });

if (!lock) {
  app.quit();
} else {
  setPendingFile(openedFile);
  // custom: a file opened while the program is already running
  app.on("second-instance", (_event, _argv, _cwd, data) => {
    const file = (data as { file?: string | null } | null)?.file;
    if (!file) return;
    setPendingFile(file);
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send(WindowEvent.EXTERNAL_FILE);
    }
  });
  app.whenReady().then(() => init());
}
