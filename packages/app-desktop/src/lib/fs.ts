/* eslint-disable no-redeclare */

import { accessSync } from "node:fs";
import path from "node:path";
import { buildDwError, type DwError, dwErr } from "@darkwrite/common";
import fse, { readFile } from "fs-extra";
import { ok, Result, ResultAsync } from "neverthrow";
import writeFile from "write-file-atomic";

export async function rmIfExists(path: string) {
  if (await fse.pathExists(path)) {
    await fse.rm(path, {
      recursive: true,
      force: true,
    });
  }
}

export function getFileInfo(filePath: string) {
  const basename = path.basename(filePath);
  const extension = path.extname(filePath);
  return fsResult(fse.stat(filePath)).map((stat) => ({
    size: stat.size,
    extension,
    basename,
  }));
}

// new result API

const fsError = (e: unknown): DwError => {
  return buildDwError("Filesystem error.", String(e));
};

/** Automatically wrap Node FS promises with ResultAsync<T, FsError> */
export const fsResult = <T>(promise: Promise<T>) =>
  ResultAsync.fromPromise(promise, fsError);

export function ls(dir: string) {
  return fsResult(fse.readdir(dir));
}

export function filterExt(files: string[], ext: string) {
  return files.filter((f) => path.extname(f) === ext);
}

export function stripExt(files: string): string;
export function stripExt(files: string[]): string[];
export function stripExt(files: string | string[]) {
  if (typeof files === "string")
    return path.basename(files, path.extname(files));
  else return files.map((f) => stripExt(f));
}

export function assertExists(filepath: string) {
  return ResultAsync.fromSafePromise(fse.pathExists(filepath)).andThen(
    (exists) => (exists ? ok() : dwErr(`File ${filepath} not found.`)),
  );
}

export const assertAccessibleSync = Result.fromThrowable(
  (filepath: string) => accessSync(filepath, fse.constants.W_OK),
  (e) => buildDwError(`File has no write access.`, String(e)),
);

export const pathExists = (filePath: string) =>
  fsResult(fse.pathExists(filePath));

export const readFileUtf8 = (filepath: string) =>
  fsResult(readFile(filepath, "utf8"));

export const readBinaryFile = (filepath: string) =>
  fsResult(readFile(filepath));

// custom: on Windows, a virus scanner or indexer can hold a file open for a
// moment, which makes the atomic "write temp file, then rename over the old
// one" fail with EPERM/EBUSY/EACCES (seen as "Darkwrite failed to start").
// Retry a few times; if it still fails, write the file in place instead.
const TRANSIENT_FS_ERRORS = new Set(["EPERM", "EBUSY", "EACCES"]);
const RETRY_DELAYS_MS = [50, 100, 200, 400, 800, 1500];

const isTransient = (e: unknown) =>
  TRANSIENT_FS_ERRORS.has((e as NodeJS.ErrnoException)?.code ?? "");

async function writeWithRetry(
  atomicWrite: () => Promise<void>,
  inPlaceWrite: () => Promise<void>,
) {
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await atomicWrite();
    } catch (e) {
      if (!isTransient(e)) throw e;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  try {
    return await atomicWrite();
  } catch (e) {
    if (!isTransient(e)) throw e;
    return inPlaceWrite();
  }
}

export const writeFileUtf8 = (filepath: string, content: string) =>
  fsResult(
    writeWithRetry(
      () => writeFile(filepath, content, "utf8"),
      () => fse.writeFile(filepath, content, "utf8"),
    ),
  );

export const writeBinaryFile = (
  filepath: string,
  buffer: Buffer | Uint8Array,
) =>
  fsResult(
    writeWithRetry(
      () => writeFile(filepath, Buffer.from(buffer)),
      () => fse.writeFile(filepath, Buffer.from(buffer)),
    ),
  );

export const ensureDir = (path: string) => fsResult(fse.ensureDir(path));
export const ensureDirs = (...paths: string[]) =>
  ResultAsync.combine(paths.map(ensureDir));
