// custom: the .md file that is being shown read only
import type { ExternalFile } from "@darkwrite/common";
import { create } from "zustand";

export const useExternalFile = create<{
  file: ExternalFile | null;
  setFile: (file: ExternalFile) => void;
}>((set) => ({
  file: null,
  setFile: (file) => set({ file }),
}));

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
