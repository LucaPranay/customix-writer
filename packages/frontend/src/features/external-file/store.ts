// custom: the .md file that is being shown read only, and which notes were
// copied from a .md file
import type { ExternalFile } from "@darkwrite/common";
import { create } from "zustand";

export const useExternalFile = create<{
  file: ExternalFile | null;
  /** ids of the notes copied from a .md file */
  copies: Set<string>;
  setFile: (file: ExternalFile) => void;
  setCopies: (ids: string[]) => void;
  addCopy: (id: string) => void;
}>((set) => ({
  file: null,
  copies: new Set(),
  setFile: (file) => set({ file }),
  setCopies: (ids) => set({ copies: new Set(ids) }),
  addCopy: (id) => set((state) => ({ copies: new Set([...state.copies, id]) })),
}));

/** True for a note that was copied from a .md file. */
export const useIsFileCopy = (noteId: string) =>
  useExternalFile((state) => state.copies.has(noteId));

export const EXTERNAL_FILE_ROUTE = "/file";

let listener: (() => void) | null = null;
let subscribed = false;

/** Calls the given function each time a file is opened while the program runs. */
export function onExternalFile(callback: () => void) {
  listener = callback;
  if (!subscribed) {
    subscribed = true;
    window.events?.onExternalFile?.(() => listener?.());
  }
  return () => {
    listener = null;
  };
}
