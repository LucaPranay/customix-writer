import { app, BrowserWindow } from "electron";
import { findMarkdownArg, setPendingFile } from "./external-file/pending-file";
import { init } from "./init";
import { WindowEvent } from "./types/window-events";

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
