import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { migrateFromOldName } from "./rename-migration";

let base: string;
const put = (path: string, text: string) => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, text);
};

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "flowy-move-"));
});
afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe("moving the notes to the new name", () => {
  const old = (...p: string[]) => join(base, "Customix Writer", ...p);
  const fresh = (...p: string[]) => join(base, "Flowy Writer", ...p);
  const run = () => migrateFromOldName(fresh(), "darkwrite-data/");

  it("copies notes and settings, leaves the old folder", () => {
    put(old("darkwrite-data", "darkwrite.db"), "db");
    put(old("darkwrite-data", "notes", "a.json"), "note");
    put(old("Local Storage", "x"), "state");
    put(old("Cache", "big"), "cache");
    expect(run()).toBe("done");
    expect(
      readFileSync(fresh("darkwrite-data", "notes", "a.json"), "utf8"),
    ).toBe("note");
    expect(existsSync(fresh("Local Storage", "x"))).toBe(true);
    expect(existsSync(fresh("Cache"))).toBe(false);
    expect(existsSync(old("darkwrite-data", "darkwrite.db"))).toBe(true);
  });

  it("never overwrites notes that are already there", () => {
    put(old("darkwrite-data", "darkwrite.db"), "old");
    put(fresh("darkwrite-data", "darkwrite.db"), "new");
    expect(run()).toBe("not-needed");
    expect(readFileSync(fresh("darkwrite-data", "darkwrite.db"), "utf8")).toBe(
      "new",
    );
  });

  it("does nothing without an old folder", () => {
    expect(run()).toBe("not-needed");
    expect(existsSync(fresh())).toBe(false);
  });
});
