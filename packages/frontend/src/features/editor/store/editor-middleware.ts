import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { type DebouncedFunc, debounce } from "lodash";
import { DarkwriteAPIClient } from "@/api/api-client";
import type { RootState } from "@/features/store/types";
import { notesSlice } from "../../note/store/note-slice";
import { editorSlice } from "./editor-slice";

const AUTOSAVE_DEBOUNCE_MS = 300;

const editorMiddleware = createListenerMiddleware();

const debouncedSaves = new Map<string, DebouncedFunc<() => Promise<void>>>();

export const flushPendingEditorSaves = () =>
  debouncedSaves.values().forEach((save) => save.flush());

editorMiddleware.startListening({
  matcher: isAnyOf(
    editorSlice.actions.updateDocumentContent,
    editorSlice.actions.updateDocumentCustomizations,
  ),
  effect: (action, listenerApi) => {
    const { noteId } = action.payload as { noteId: string };

    // custom: the program already stores a new "last changed" time with each
    // save; the lists on Home and in the search window read it from memory, so
    // it is refreshed here too, and an edited note moves to the top at once
    listenerApi.dispatch(
      notesSlice.actions.updateNote({
        id: noteId,
        changes: { modifiedAt: new Date().toISOString() },
      }),
    );

    let debouncedSave = debouncedSaves.get(noteId);

    if (!debouncedSave) {
      debouncedSave = debounce(async () => {
        const state = listenerApi.getState() as RootState;
        const document = state.editor.docs[noteId];

        if (document) {
          await DarkwriteAPIClient.note.setDocument(
            noteId,
            JSON.stringify(document),
          );
        }
      }, AUTOSAVE_DEBOUNCE_MS);

      debouncedSaves.set(noteId, debouncedSave);
    }

    debouncedSave();
  },
});

export default editorMiddleware;
