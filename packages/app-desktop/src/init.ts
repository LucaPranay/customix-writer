import path, { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDwError,
  type DarkwriteIPCBridge,
  type DarkwriteUserSettings,
  type DwError,
  panic,
} from "@darkwrite/common";
import { app, BrowserWindow, dialog, protocol, shell } from "electron";
import log from "electron-log/main.js";
import { okAsync, ResultAsync } from "neverthrow";
import { embedProtocolHandler } from "@/embed/embed-protocol-handler";
import { BackupApiBridge } from "./api/backup.electron";
import { setupCsp } from "./csp";
import { db, initDatabase, migrateDatabaseOrExit } from "./db";
import { initDevtools } from "./debug/server";
import { EmbedAPI } from "./embed/embed.handler";
import { EmbedService } from "./embed/embed.service";
import { ExternalFileAPI } from "./external-file/external-file.handler";
import { setFocusLook, setFocusMode } from "./focus-mode";
import { initI18n, setLanguage } from "./i18n";
import { setupAPI } from "./ipc/api";
import { SettingsAPI } from "./ipc/settings.handler";
import { EmbedFileStore } from "./lib/blob-store";
import { DesktopApiBridge } from "./lib/desktop-integration";
import { isDev } from "./lib/dev";
import { DocumentFileStore } from "./lib/document-store";
import { CURRENT_VERSION, OnboardingService } from "./lib/onboarding-state";
import { Paths } from "./lib/paths";
import { updateCheckHandler } from "./lib/update";
import { FileLinkAPI } from "./link/file-link.handler";
import { FileLinkService } from "./link/file-link.service";
import { initAppMenu, showAppMenu } from "./menu";
import { webcontentsUrl } from "./metadata.json";
import { NoteAPI } from "./note/note.handler";
import { NoteService } from "./note/note.service";
import { NoteQueryService } from "./note/note-query.service";
import { DocumentService } from "./service/document.service";
import { SettingsService } from "./settings/settings.service";
import { applySpellcheckLanguages } from "./spellcheck";
import { ThemeAPI } from "./theme/theme.handler";
import { ThemeService } from "./theme/theme.service";
import { type HandlerImplements, handler } from "./types";
import {
  constructWindow,
  setupWindowEvents as setupBrowserWindowEvents,
} from "./window";
import { WorkspaceAPI } from "./workspace/workspace.handler";
import { WorkspaceService } from "./workspace/workspace.service";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEV_SERVER_URL =
  process.env.ELECTRON_RENDERER_URL ?? "http://localhost:5173";

let win: BrowserWindow | null;

const bail = (msg: string | DwError): never => {
  log.error("== INITIALIZATION FAILURE ==");
  dialog.showErrorBox(
    "Customix Writer failed to start",
    typeof msg === "string" ? msg : `${msg.message} cause:${String(msg.cause)}`,
  );
  app.quit();
  panic(typeof msg === "string" ? msg : `${msg.message} cause:${msg.cause}`);
};

async function showMainWindow(
  settings: DarkwriteUserSettings,
  background: string,
) {
  win = new BrowserWindow(constructWindow(settings, background));

  setupBrowserWindowEvents(win);
  applySpellcheckLanguages(win, settings.editor.spellcheckLanguages);

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  setupCsp();
  if (isDev()) {
    await win.loadURL(DEV_SERVER_URL);
  } else {
    win.loadFile(join(__dirname, webcontentsUrl));
  }
  initAppMenu();
}

function setupWindowEvents() {
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
      win = null;
    }
  });

  app.on("second-instance", () => {
    const mainWindow = BrowserWindow.getAllWindows()[0];
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

export async function init() {
  log.initialize();
  log.transports.file.level = isDev() ? "debug" : "info";

  const onboardingService = OnboardingService(
    Paths.ONBOARD_FLAG_PATH,
    Paths.VERSION_FLAG_PATH,
  );

  const initializationResult = await Paths.initialize()
    .orElse((err) => bail(err))
    .map(initDatabase)
    .andThen(migrateDatabaseOrExit) // this intentionally shows an error box, quits, then throws if anything goes wrong.
    .orElse(() => panic("Database failed to migrate!"))
    .andThen(() => onboardingService.markVersionMigrated(CURRENT_VERSION));

  if (initializationResult.isErr()) {
    bail(initializationResult.error);
  }

  const documentStore = DocumentFileStore(Paths.NOTE_CONTENTS_DIR);
  const documentService = DocumentService(documentStore);
  const blobStore = EmbedFileStore();
  const embedService = EmbedService(db, blobStore);
  const workspaceService = WorkspaceService(db, documentService);
  const themeStore = DocumentFileStore(Paths.THEME_DIR);
  const settingsService = SettingsService(Paths.SETTINGS_PATH);
  const themeService = ThemeService(themeStore, settingsService.getSettings);
  const fileLinkService = FileLinkService(db);
  const noteQueryService = NoteQueryService(db);
  const noteService = NoteService(db, documentService);

  const apiBridge: HandlerImplements<DarkwriteIPCBridge> = {
    // custom: opening .md files from Windows
    externalFile: ExternalFileAPI(join(Paths.DATA_DIR, "external-files.json")),
    theme: ThemeAPI(themeService),
    desktop: DesktopApiBridge,
    fileLink: FileLinkAPI(fileLinkService),
    backup: BackupApiBridge,
    settings: SettingsAPI(settingsService, (settings) => {
      if (setLanguage(settings.client.language)) initAppMenu();
      if (win) {
        applySpellcheckLanguages(win, settings.editor.spellcheckLanguages);
      }
    }),
    embed: EmbedAPI(embedService),
    workspace: WorkspaceAPI(workspaceService),
    note: NoteAPI(noteService, noteQueryService, documentService),
    checkUpdate: updateCheckHandler,
    showAppMenu: handler(() => {
      showAppMenu();
      return okAsync();
    }),
    // custom: the window cannot be squeezed below this width (it is wider
    // while the left sidebar is open than when it is closed)
    setAlwaysOnTop: handler((on: boolean) => {
      // switching off first makes Windows take the new state also right after a start
      win?.setAlwaysOnTop(false);
      if (on) win?.setAlwaysOnTop(true, "floating");
      return okAsync();
    }),
    setWindowOpacity: handler((percent: number) => {
      if (win && Number.isFinite(percent)) {
        win.setOpacity(Math.min(100, Math.max(20, percent)) / 100);
      }
      return okAsync();
    }),
    // custom: focus mode (see focus-mode.ts)
    setFocusMode: handler((on: boolean, blur: number, dim: number) => {
      setFocusLook(blur, dim);
      // runs on its own: the picture takes a moment, the page is told when it is on
      if (win) void setFocusMode(win, Boolean(on));
      return okAsync();
    }),
    setFocusLook: handler((blur: number, dim: number) => {
      setFocusLook(blur, dim);
      return okAsync();
    }),
    // custom: the words of the user dictionary, and taking one out again
    listDictionaryWords: handler(() =>
      ResultAsync.fromPromise(
        win
          ? win.webContents.session.listWordsInSpellCheckerDictionary()
          : Promise.resolve([] as string[]),
        (e) => buildDwError("Could not read the dictionary.", String(e)),
      ),
    ),
    removeWordFromDictionary: handler((word: string) => {
      const clean = typeof word === "string" ? word.trim() : "";
      if (win && clean) {
        win.webContents.session.removeWordFromSpellCheckerDictionary(clean);
      }
      return okAsync();
    }),
    // custom: "Add to dictionary" in the right-click menu of a misspelled word
    addWordToDictionary: handler((word: string) => {
      const clean = typeof word === "string" ? word.trim() : "";
      if (win && clean)
        win.webContents.session.addWordToSpellCheckerDictionary(clean);
      return okAsync();
    }),
    setMinWindowWidth: handler((width: number) => {
      if (win && Number.isFinite(width)) {
        const [, minHeight] = win.getMinimumSize();
        const minWidth = Math.max(200, Math.round(width));
        win.setMinimumSize(minWidth, minHeight);
        // a window that is already narrower grows to the new minimum
        const [currentWidth, currentHeight] = win.getSize();
        if (
          !win.isMaximized() &&
          !win.isFullScreen() &&
          currentWidth < minWidth
        ) {
          win.setSize(minWidth, currentHeight);
        }
      }
      return okAsync();
    }),
    onboarding: onboardingService.ipcHandlers,
  };

  setupAPI(apiBridge);

  await workspaceService
    .initializeDefaultWorkspace()
    .orElse(bail)
    .andThen(settingsService.loadFromFile);

  // must happen after settings are loaded and before the menu is built
  initI18n(settingsService.getSettings().client.language);

  // We change the session data directory to avoid polluting user data any further
  app.setPath("sessionData", Paths.SESSION_DATA_DIR);
  setupWindowEvents();
  protocol.handle("embed", embedProtocolHandler(embedService));

  showMainWindow(
    settingsService.getSettings(),
    themeService.getDefaultWindowBackground(),
  );
  if (isDev()) initDevtools(1200);
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0)
      showMainWindow(
        settingsService.getSettings(),
        themeService.getDefaultWindowBackground(),
      );
  });
}
