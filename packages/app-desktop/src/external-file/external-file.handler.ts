// custom: showing a .md file read only, remembering the note copied from it,
// and saving Markdown outside the program
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import {
  buildDwError,
  type ExternalFile,
  type ExternalSource,
  type IExternalFileAPI,
} from "@darkwrite/common";
import log from "electron-log/main.js";
import { ResultAsync } from "neverthrow";
import { showSaveDialog, whenDialogCancelled } from "@/api/dialog";
import { writeFileUtf8 } from "@/lib/fs";
import { type HandlerImplements, handler } from "../types/ipc-handler";
import { takePendingFile } from "./pending-file";

type CopyRecord = ExternalSource & { hash: string };

const hashOf = (content: string) =>
  createHash("sha256").update(content).digest("hex");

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

  const readPending = async (): Promise<ExternalFile | null> => {
    const path = takePendingFile();
    if (!path) return null;
    const content = await readFile(path, "utf8");
    const hash = hashOf(content);
    const copy = Object.entries(await readRecords())
      .reverse()
      .find(([, r]) => r.path === path && r.hash === hash);
    return {
      path,
      name: basename(path, extname(path)),
      content,
      copyNoteId: copy?.[0] ?? null,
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

  return {
    takePending: handler(() =>
      result(readPending(), "Could not read the file."),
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
      result(
        readRecords().then((records) => {
          const record = records[noteId];
          return record ? { path: record.path, crlf: record.crlf } : null;
        }),
        "Could not read the source of the note.",
      ),
    ),
    saveAs: handler((content: string, sourcePath: string) =>
      showSaveDialog({
        defaultPath: join(
          dirname(sourcePath),
          `${basename(sourcePath, extname(sourcePath))} (copy).md`,
        ),
        filters: [{ name: "Markdown files", extensions: ["md", "markdown"] }],
      })
        .andThen((path) => writeFileUtf8(path, content).map(() => path))
        .orElse(whenDialogCancelled(undefined)),
    ),
  };
}
