// custom: what can be done with a .md file: edit a copy of it, write the file
// somewhere else, and learn how the original is doing
import type { ExternalSource } from "@darkwrite/common";
import { useEffect, useRef, useState } from "react";
import { DarkwriteAPIClient } from "@/api/api-client";
import { useEditorActions } from "@/features/editor/store/editor-actions";
import { showExportToast } from "@/features/export/export-toast";
import { markdownToDocument } from "@/features/export/serializers";
import { navigateToNote } from "@/features/navigation/navigator";
import { createNote } from "@/features/note/store/note.thunk";
import { selectNoteById } from "@/features/note/store/note-selectors";
import notify from "@/features/notifications/notify";
import { useAppDispatch, useAppStore } from "@/features/store/hooks";
import { EXTERNAL_FILE_ROUTE, useExternalFile } from "./store";

/** Switches from reading the file to writing in a note made from it. */
export function useEditCopy() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { setEditable } = useEditorActions();
  const busy = useRef(false);

  const makeCopy = async () => {
    const file = useExternalFile.getState().file;
    if (!file) return;

    // the copy made earlier from the same content, unless it was thrown away
    const existing = file.copyNoteId
      ? selectNoteById(store.getState(), file.copyNoteId)
      : undefined;
    const usable =
      existing &&
      !existing.isTrashed &&
      existing.workspaceId === store.getState().session.workspaceId;
    let noteId = usable ? existing.id : null;

    if (!noteId) {
      const created = await dispatch(
        createNote({ navigateAfter: false, overrides: { title: file.name } }),
      );
      if (created.isErr()) {
        notify.error("Could not make the copy.");
        return;
      }
      noteId = created.value.id;
      // a new note comes with its default look; only the text is replaced
      const blank = await DarkwriteAPIClient.note.getDocument(noteId);
      const saved = await DarkwriteAPIClient.note.setDocument(
        noteId,
        JSON.stringify({
          ...(blank.isOk() ? blank.value.document : { customizations: {} }),
          contents: markdownToDocument(file.content),
        }),
      );
      if (saved.isErr()) {
        notify.error("Could not make the copy.");
        return;
      }
      await DarkwriteAPIClient.externalFile.rememberCopy(
        file.path,
        file.content,
        noteId,
      );
      useExternalFile.setState({ file: { ...file, copyNoteId: noteId } });
      useExternalFile.getState().addCopy(noteId);
    }

    setEditable(true);
    navigateToNote(noteId);
  };

  return async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      await makeCopy();
    } finally {
      busy.current = false;
    }
  };
}

/** Writes the file shown read only to another place, exactly as it is. */
export async function exportShownFile() {
  const file = useExternalFile.getState().file;
  if (!file) return;
  const saved = await DarkwriteAPIClient.externalFile.saveAs(
    file.content,
    file.path,
  );
  if (saved.isErr()) notify.error("Could not write the file.");
  else if (saved.value) showExportToast(saved.value);
}

/** Opens the file again by its path, read only, as it is now. */
export async function openFileAgain(
  path: string,
  navigate: (to: string) => void,
) {
  const read = await DarkwriteAPIClient.externalFile.read(path);
  if (read.isErr()) {
    notify.error("Could not open the file.");
    return false;
  }
  useExternalFile.getState().setFile(read.value);
  navigate(EXTERNAL_FILE_ROUTE);
  return true;
}

/** The .md file this note was copied from, if it was, and how it is today. */
export function useNoteSource(noteId: string) {
  const [source, setSource] = useState<ExternalSource | null>(null);
  useEffect(() => {
    setSource(null);
    let current = true;
    DarkwriteAPIClient.externalFile?.getSource(noteId).map((found) => {
      if (current) setSource(found);
    });
    return () => {
      current = false;
    };
  }, [noteId]);
  return source;
}
