// custom: showing a .md file read only, remembering the note copied from it,
// and saving Markdown outside the program
import { createHash } from "node:crypto";
import { readFile, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import {
  buildDwError,
  type ExternalFile,
  type ExternalPick,
  type ExternalSource,
  type IExternalFileAPI,
} from "@darkwrite/common";
import log from "electron-log/main.js";
import { ResultAsync } from "neverthrow";
import {
  showOpenDialog,
  showSaveDialog,
  whenDialogCancelled,
} from "@/api/dialog";
import { writeFileUtf8 } from "@/lib/fs";
import { type HandlerImplements, handler } from "../types/ipc-handler";
import { takePendingFile } from "./pending-file";

type CopyRecord = { path: string; crlf: boolean; hash: string };

const hashOf = (content: string) =>
  createHash("sha256").update(content).digest("hex");

const nameOf = (path: string) => basename(path, extname(path));

export function ExternalFileAPI(
  recordsPath: string,
): HandlerImplements<IExternalFileAPI> {
  const readRecords = async (): Promise<Record<string, CopyRecord>> => {
    try {
      return JSON.parse(await readFile(recordsPath, "utf8"));
    } catch {
      return {}; // not written yet, or damaged: copies are simply made anew
    }
  };

  const result = <T>(promise: Promise<T>, message: string) =>
    ResultAsync.fromPromise(promise, (e) => buildDwError(message, String(e)));

  const readFileAt = async (path: string): Promise<ExternalFile> => {
    const content = await readFile(path, "utf8");
    const hash = hashOf(content);
    const copy = Object.entries(await readRecords())
      .reverse()
      .find(([, r]) => r.path === path && r.hash === hash);
    return { path, name: nameOf(path), content, copyNoteId: copy?.[0] ?? null };
  };

  const readPending = async (): Promise<ExternalFile | null> => {
    const path = takePendingFile();
    return path ? readFileAt(path) : null;
  };

  const readPicked = async (path: string): Promise<ExternalPick> => {
    const extension = extname(path).toLowerCase();
    if (extension === ".md" || extension === ".markdown") {
      return { kind: "markdown", file: await readFileAt(path) };
    }
    return {
      kind: "other",
      name: nameOf(path),
      type: extension === ".json" ? "json" : "html",
      content: await readFile(path, "utf8"),
    };
  };

  const remember = async (path: string, content: string, noteId: string) => {
    const records = await readRecords();
    records[noteId] = {
      path,
      hash: hashOf(content),
      crlf: content.includes("\r\n"),
    };
    await writeFile(recordsPath, JSON.stringify(records, null, 2), "utf8");
  };

  const sourceOf = async (noteId: string): Promise<ExternalSource | null> => {
    const record = (await readRecords())[noteId];
    if (!record) return null;
    const base = {
      path: record.path,
      name: nameOf(record.path),
      crlf: record.crlf,
    };
    try {
      const [info, content] = await Promise.all([
        stat(record.path),
        readFile(record.path, "utf8"),
      ]);
      return {
        ...base,
        status: hashOf(content) === record.hash ? "same" : "changed",
        changedAt: info.mtime.toISOString(),
      };
    } catch {
      return { ...base, status: "missing", changedAt: null };
    }
  };

  return {
    takePending: handler(() =>
      result(readPending(), "Could not read the file."),
    ),
    read: handler((path: string) =>
      result(readFileAt(path), "Could not read the file."),
    ),
    pick: handler(() =>
      showOpenDialog({
        properties: ["openFile"],
        filters: [
          { name: "Markdown files", extensions: ["md", "markdown"] },
          { name: "HTML files", extensions: ["html", "htm"] },
          { name: "Flowy Writer JSON", extensions: ["json"] },
        ],
      })
        .andThen((paths) =>
          result(readPicked(paths[0]), "Could not read the file."),
        )
        .orElse(whenDialogCancelled(null as ExternalPick | null)),
    ),
    rememberCopy: handler((path: string, content: string, noteId: string) =>
      // if it fails the note is still there; a new copy is made next time
      ResultAsync.fromSafePromise(
        remember(path, content, noteId).catch((e) =>
          log.error("Could not remember the copy", e),
        ),
      ).map(() => {}),
    ),
    getSource: handler((noteId: string) =>
      result(sourceOf(noteId), "Could not read the source of the note."),
    ),
    listSources: handler(() =>
      result(
        readRecords().then((records) => Object.keys(records)),
        "Could not read the list of copies.",
      ),
    ),
    saveAs: handler((content: string, sourcePath: string) =>
      showSaveDialog({
        defaultPath: join(
          dirname(sourcePath),
          `${nameOf(sourcePath)} (copy).md`,
        ),
        filters: [{ name: "Markdown files", extensions: ["md", "markdown"] }],
      })
        .andThen((path) => writeFileUtf8(path, content).map(() => path))
        .orElse(whenDialogCancelled(undefined)),
    ),
  };
}
