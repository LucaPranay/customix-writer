import type { ResultAsync } from "neverthrow";
import type {
  DarkwriteDesktopClientInfo,
  UpdateServerResponse,
} from "./client";
import type { NativeContextMenuData } from "./context-menu";
import type { CreateEmbedDTO } from "./dto/request/embed.request";
import type {
  CreateWorkspaceDTO,
  UpdateWorkspaceDTO,
} from "./dto/request/workspace.request";
import type { ThemesResponseDTO } from "./dto/response/theme.response";
import type { EmbedResponseDTO } from "./embed";
import type { Font } from "./font";
import type { FileLinkMetadata } from "./link";
import type {
  Note,
  NoteContentResponseDTO,
  NoteExportFormat,
  NoteImportResult,
  NotePartial,
  NotesResponseDTO,
} from "./note";
import type { PageSize } from "./pdf";
import type { DwError, DwResultAsync } from "./result";
import type { DarkwriteUserSettings } from "./settings";
import type { WorkspaceResponseDTO, WorkspacesResponseDTO } from "./workspace";

export type ApiResult<T> = ResultAsync<T, DwError>;
export type NoReturn = ResultAsync<void, never>;

export interface INoteAPI {
  /**
   * Save a newly created note.
   */
  create: (note: Note) => ApiResult<void>;

  patchAll: (notes: NotePartial[]) => ApiResult<void>;

  /**
   * **PERMANENTLY** deletes a note. This is **NOT** the same as moving to trash. If you
   * want to move a note to the trash can, do an update request with `isTrashed`.
   * @remarks This action is irreversible.
   * @param id
   * @returns
   */
  delete: (id: string) => ApiResult<void>;

  /**
   * @param workspaceId
   * @returns all notes in a workspace.
   */
  getAllByWorkspaceId: (workspaceId: string) => ApiResult<NotesResponseDTO>;

  getDocument: (id: string) => ApiResult<NoteContentResponseDTO>;

  setDocument: (id: string, serializedDocument: string) => ApiResult<void>;

  clearTrash: (workspaceId: string) => ApiResult<void>;

  /** @returns the file path of the exported PDF, or undefined if the export was cancelled. */
  export: (
    fileContent: string,
    fileType: NoteExportFormat,
    title?: string,
  ) => ApiResult<string | undefined>;

  /** @returns the file path of the exported PDF, or undefined if the export was cancelled. */
  exportPdf: (
    html: string,
    title?: string,
    pageSize?: PageSize,
  ) => ApiResult<string | undefined>;
  import: () => ApiResult<NoteImportResult>;
}

export interface IWorkspaceAPI {
  create: (dto: CreateWorkspaceDTO) => ApiResult<WorkspaceResponseDTO>;
  update: (
    id: string,
    dto: UpdateWorkspaceDTO,
  ) => ApiResult<WorkspaceResponseDTO>;
  getAll: () => ApiResult<WorkspacesResponseDTO>;
  delete: (id: string) => ApiResult<void>;
}

export interface IEmbedAPI {
  create: (dto: CreateEmbedDTO) => ApiResult<EmbedResponseDTO>;
  getById: (id: string) => ApiResult<EmbedResponseDTO>;
  getEncoded: (ids: string[]) => ApiResult<Record<string, string>>;
  download: (id: string) => ApiResult<void>;
}

export interface ISettingsAPI {
  getUserSettings: () => ApiResult<DarkwriteUserSettings>;
  saveUserSettings: (settings: DarkwriteUserSettings) => NoReturn;
}

export interface IThemeAPI {
  getThemes: () => ApiResult<ThemesResponseDTO>;
  importTheme: () => ApiResult<void>;
  openThemeFolder: () => NoReturn;
}

export interface IContextMenuAPI {
  copy: () => NoReturn;
  cut: () => NoReturn;
  paste: () => NoReturn;
  /** May be referred as "paste and match style" in some platforms. */
  pasteWithoutFormatting: () => NoReturn;
  selectAll: () => NoReturn;
  delete: () => NoReturn;
  changeSpelling: (suggestion: string) => NoReturn;
}

export interface IShellAPI {
  showItemInFolder: (filePath: string) => NoReturn;
}

export interface IDesktopAPI {
  getFontList: () => ApiResult<Font[]>;
  getSystemAccentColor: () => ApiResult<string>;
  getClientInfo: () => ApiResult<DarkwriteDesktopClientInfo>;
  contextMenu: IContextMenuAPI;
  shell: IShellAPI;
  relaunch: () => NoReturn;
}

export interface IBackupAPI {
  performBackup: () => ApiResult<void>;
  pushFile: (filename: string, content: string) => ApiResult<void>;
  finishExport: () => ApiResult<void>;
  chooseArchive: () => ResultAsync<string | null, never>;
  restoreBackup: (archivePath: string) => ApiResult<void>;
  initCache: () => NoReturn;
}

export type CheckUpdateFn = () => DwResultAsync<
  UpdateServerResponse | undefined
>;

export interface IOnboardingAPI {
  isNewUser: () => ApiResult<boolean>;
  markFinished: () => ApiResult<void>;
}

export interface IFileLinkAPI {
  /** Opens a file picker, creates a linked file record, and returns its metadata. Returns null if the dialog was cancelled. */
  pickAndCreate: () => ApiResult<FileLinkMetadata | null>;
  /** Creates a linked file record from the given absolute file path. */
  createFromPath: (filePath: string) => ApiResult<FileLinkMetadata>;
  getById: (id: string) => ApiResult<FileLinkMetadata>;
  /** Opens the linked file in the OS default application. */
  openById: (id: string) => NoReturn;
  getAll: () => ApiResult<FileLinkMetadata[]>;
}

/** Desktop specific bridge. This is decorated with IEmbedAPI on the frontend */
export interface DesktopEmbedAPI {
  createFromLocalFile: (
    filePath: string,
    workspaceId: string,
  ) => ApiResult<EmbedResponseDTO>;
  createFromArrayBuffer: (
    buffer: ArrayBuffer,
    filetype: string,
    workspaceId: string,
  ) => ApiResult<EmbedResponseDTO>;
  getById: (id: string) => ApiResult<EmbedResponseDTO>;
  getEncoded: (ids: string[]) => ApiResult<Record<string, string>>;
  download: (id: string) => NoReturn;
}

/** custom: a .md file handed to the program by Windows ("Open with") */
export type ExternalFile = {
  path: string;
  /** file name without the extension */
  name: string;
  content: string;
  /** the note already made from exactly this content, if there is one */
  copyNoteId: string | null;
};

/** custom: the .md file a note was copied from, and how it is today */
export type ExternalSource = {
  path: string;
  /** file name without the extension */
  name: string;
  crlf: boolean;
  /** same as when the copy was made, changed since, or no longer there */
  status: "same" | "changed" | "missing";
  /** when the file was last changed (ISO), if it is still there */
  changedAt: string | null;
};

/** custom: what the "Open file" button of the Home page brings back */
export type ExternalPick =
  | { kind: "markdown"; file: ExternalFile }
  | { kind: "other"; name: string; type: "html" | "json"; content: string };

export interface IExternalFileAPI {
  /** the file waiting to be shown, if any; it is handed out only once */
  takePending: () => ApiResult<ExternalFile | null>;
  rememberCopy: (path: string, content: string, noteId: string) => NoReturn;
  getSource: (noteId: string) => ApiResult<ExternalSource | null>;
  /** the ids of all notes that were copied from a .md file */
  listSources: () => ApiResult<string[]>;
  /** reads a .md file again, by its path */
  read: (path: string) => ApiResult<ExternalFile>;
  /** the "Open file" dialog; null when it is cancelled */
  pick: () => ApiResult<ExternalPick | null>;
  /** asks where to save; the suggested name never is the original one */
  saveAs: (
    content: string,
    sourcePath: string,
  ) => ApiResult<string | undefined>;
}

export type DarkwriteIPCBridge = {
  /** custom: opening .md files from Windows */
  externalFile: IExternalFileAPI;
  note: INoteAPI;
  workspace: IWorkspaceAPI;
  embed: DesktopEmbedAPI;
  settings: ISettingsAPI;
  theme: IThemeAPI;
  desktop: IDesktopAPI;
  backup: IBackupAPI;
  onboarding: IOnboardingAPI;
  fileLink: IFileLinkAPI;
  checkUpdate: CheckUpdateFn;
  showAppMenu: () => NoReturn;
  /** custom: smallest width the window may be squeezed to, in pixels */
  setMinWindowWidth: (width: number) => NoReturn;
  /** custom: keeps the window above all other windows (the pin button) */
  setAlwaysOnTop: (on: boolean) => NoReturn;
  /** custom: transparency of the whole window, 20 to 100 percent */
  setWindowOpacity: (percent: number) => NoReturn;
  /** custom: focus mode, a blurred and darkened picture of the screens behind the window */
  setFocusMode: (on: boolean, blur: number, dim: number) => NoReturn;
  /** custom: blur in px and darkness in percent of the focus mode picture */
  setFocusLook: (blur: number, dim: number) => NoReturn;
  /** custom: the words the user added to the spell check dictionary */
  listDictionaryWords: () => ApiResult<string[]>;
  /** custom: takes a word out of the spell check dictionary of the user */
  removeWordFromDictionary: (word: string) => NoReturn;
  /** custom: adds a word to the spell check dictionary of the user (kept after a restart) */
  addWordToDictionary: (word: string) => NoReturn;
};

export interface WindowEvents {
  onEnterFullScreen: (callback: () => void) => void;
  onExitFullScreen: (callback: () => void) => void;
  onContextMenu: (callback: (data: NativeContextMenuData) => void) => void;
  /** Fired whenever a file link is created in any window, so every
   * window can keep its in-memory file link list in sync. */
  onFileLinkCreated: (callback: (link: FileLinkMetadata) => void) => void;
  /** custom: fired when focus mode starts or ends (it also ends by itself) */
  onFocusModeChange: (callback: (on: boolean) => void) => void;
  /** custom: a .md file was opened while the program was already running */
  onExternalFile: (callback: () => void) => void;
  menu: {
    onCreateNote: (callback: () => void) => void;
    /** custom: Help > Keyboard shortcuts */
    onOpenShortcuts: (callback: () => void) => void;
  };
}
