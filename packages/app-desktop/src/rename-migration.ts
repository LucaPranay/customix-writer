// custom: the program was called Customix Writer. At its first start under the
// new name it copies the notes and settings from the old folder. The old folder
// is only read. This file must not import Electron, so that it can be tested.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
} from "node:fs";
import { dirname, join } from "node:path";

export const OLD_PRODUCT_NAME = "Customix Writer";

// rebuilt by the program on its own, or only true while the old one runs
const SKIPPED = new Set([
  "Cache",
  "Code Cache",
  "GPUCache",
  "DawnGraphiteCache",
  "DawnWebGPUCache",
  "GPUPersistentCache",
  "GrShaderCache",
  "ShaderCache",
  "lockfile",
  "DevToolsActivePort",
  "logs",
]);

const copyable = (source: string) => {
  const name = source.slice(dirname(source).length + 1);
  return !SKIPPED.has(name);
};

export type MigrationResult = "done" | "not-needed";

/**
 * @param newRoot folder of the program under its new name
 * @param dataDir name of the notes folder inside it
 * @throws when the old notes exist but could not be copied
 */
export function migrateFromOldName(
  newRoot: string,
  dataDir: string,
): MigrationResult {
  const oldRoot = join(dirname(newRoot), OLD_PRODUCT_NAME);
  const database = "darkwrite.db";
  const target = join(newRoot, dataDir);
  if (existsSync(join(target, database))) return "not-needed";
  if (!existsSync(join(oldRoot, dataDir, database))) return "not-needed";

  mkdirSync(newRoot, { recursive: true });
  const dataName = join(dataDir).replace(/[\\/]+$/, "");
  for (const entry of readdirSync(oldRoot)) {
    if (entry === dataName || SKIPPED.has(entry)) continue;
    try {
      cpSync(join(oldRoot, entry), join(newRoot, entry), {
        recursive: true,
        force: false,
        filter: copyable,
      });
    } catch {
      // window sizes and the like: the program works without them
    }
  }

  // the notes last, under a temporary name, so a half copy is never used
  const moving = join(newRoot, `${dataName}.moving-${Date.now()}`);
  cpSync(join(oldRoot, dataDir), moving, { recursive: true });
  const finalName = join(newRoot, dataName);
  if (existsSync(finalName)) {
    renameSync(finalName, `${finalName}.empty-${Date.now()}`);
  }
  renameSync(moving, finalName);
  return "done";
}
